import { HTTPException } from "hono/http-exception";
import type { z } from "zod";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { createPaymentLink, getPaymentRequest } from "./payos.js";
import { recordTopupPayment } from "../wallets/wallets.repository.js";
import { getAppliedSettings } from "../../system/settings/settings.service.js";
import type {
  cancelOwnerBookingSchema,
  collectBookingPaymentSchema,
  createGuestBookingSchema,
  createMatchSchema,
  OpenMatchesQuery,
  OwnerBookingsQuery,
} from "./matches.schema.js";
import { vietnamDay } from "../../public/public-venues/public-venues.schema.js";
import {
  assertRole, availableSlots, cancelOwnerBooking, cancelRoom, collectOwnerBookingPayment, configureSport,
  createGuestBooking as createGuestBookingRecord, createRoom, decideRoomBooking, getOwnerBooking,
  getOwnedPayment, getRoom, joinRoom, listRefunds, listSportConfigs, openRooms, ownerBookings, payWithWallet as payWithWalletRecord,
  hasDueRooms, processDueRooms, processRoom, recordPayment, savePaymentLink, syncCandidatePayments, withdrawRoom,
} from "./matches.repository.js";

type Bindings = AppEnv["Bindings"];
type GuestBookingInput = z.infer<typeof createGuestBookingSchema>;
type CollectPaymentInput = z.infer<typeof collectBookingPaymentSchema>;
type CancelOwnerBookingInput = z.infer<typeof cancelOwnerBookingSchema>;
type CreateMatchInput = z.infer<typeof createMatchSchema>;
function paymentConfig(env: Bindings) {
  return {
    clientId: env.PAYOS_CLIENT_ID, apiKey: env.PAYOS_API_KEY,
    checksumKey: env.PAYOS_CHECKSUM_KEY, apiUrl: env.PAYOS_API_URL,
    returnUrl: env.PAYOS_RETURN_URL, cancelUrl: env.PAYOS_CANCEL_URL,
  };
}
async function attachLink(env: Bindings, payment: {
  id: string; orderCode: number; amount: number; expiresAt: Date;
  checkoutUrl: string | null; qrCode: string | null;
}) {
  if (payment.checkoutUrl && payment.qrCode) return payment;
  const link = await createPaymentLink(paymentConfig(env), payment.orderCode,
    payment.amount, payment.expiresAt);
  return withDb(env.DATABASE_URL, (db) => savePaymentLink(db, payment.id, link));
}

export async function create(env: Bindings, actor: { id: string; role: string },
  input: CreateMatchInput) {
  assertRole(actor.role, ["PLAYER"]);
  const result = await withDb(env.DATABASE_URL, async (db) => {
    const settings = await getAppliedSettings(db);
    return createRoom(db, actor.id, input, settings.paymentTimeoutMinutes);
  });
  try {
    return { ...result, payment: await attachLink(env, result.payment) };
  } catch {
    // The private draft and reservation remain recoverable via /payment-link.
    return { ...result, payment: result.payment, paymentProviderUnavailable: true };
  }
}
export async function createGuestBooking(env: Bindings, actor: { id: string; role: string },
  input: GuestBookingInput) {
  assertRole(actor.role, ["VENUE_OWNER"]);
  return withDb(env.DATABASE_URL, (db) => createGuestBookingRecord(db, actor.id, input));
}
export async function join(env: Bindings, actor: { id: string; role: string }, id: string) {
  assertRole(actor.role, ["PLAYER"]);
  const result = await withDb(env.DATABASE_URL, async (db) => {
    const settings = await getAppliedSettings(db);
    return joinRoom(db, id, actor.id, settings.paymentTimeoutMinutes);
  });
  if (!result.payment) return result;
  try {
    return { ...result, payment: await attachLink(env, result.payment) };
  } catch {
    return { ...result, paymentProviderUnavailable: true };
  }
}
export async function payWithWallet(env: Bindings, actor: { id: string; role: string }, id: string, kind: string) {
  assertRole(actor.role, ["PLAYER"]);
  return withDb(env.DATABASE_URL, (db) => payWithWalletRecord(db, id, actor.id, kind));
}
export async function link(env: Bindings, actor: { id: string; role: string }, id: string, kind: string) {
  assertRole(actor.role, ["PLAYER"]);
  if (kind === "SETTLEMENT") {
    await withDb(env.DATABASE_URL, (db) => processRoom(db, id));
  }
  const payment = await withDb(env.DATABASE_URL, (db) => getOwnedPayment(db, id, actor.id, kind));
  return { payment: await attachLink(env, payment) };
}
/**
 * Server-side reconciliation for environments where the PayOS webhook cannot
 * reach the backend (local runs): ask PayOS's merchant API for the order status
 * and pass a confirmed PAID order through the same idempotent path as the webhook.
 * The client never supplies the paid status, amount, or reference.
 */
async function syncRoomPayments(env: Bindings, roomId: string) {
  const candidates = await withDb(env.DATABASE_URL, (db) => syncCandidatePayments(db, roomId));
  for (const candidate of candidates) {
    try {
      const provider = await getPaymentRequest(paymentConfig(env), candidate.orderCode);
      if (!provider.paid) continue;
      await withDb(env.DATABASE_URL, (db) => recordPayment(db, {
        orderCode: provider.orderCode, amount: provider.amount,
        currency: "VND", paymentLinkId: provider.paymentLinkId, reference: provider.reference,
      }));
    } catch {
      // Keep serving the stored state; the signed webhook or a later check can settle it.
    }
  }
}
export async function details(env: Bindings, actorId: string, id: string) {
  await syncRoomPayments(env, id);
  return withDb(env.DATABASE_URL, async (db) => {
    await processRoom(db, id);
    return getRoom(db, id, actorId);
  });
}
export const withdraw = (env: Bindings, actorId: string, id: string) =>
  withDb(env.DATABASE_URL, async (db) => {
    const settings = await getAppliedSettings(db);
    return withdrawRoom(db, id, actorId, settings.withdrawalCutoffHours);
  });
export const cancel = (env: Bindings, actor: { id: string; role: string }, id: string, reason: string) =>
  withDb(env.DATABASE_URL, (db) => cancelRoom(db, id, actor.id, actor.role, reason));
export async function decide(env: Bindings, actor: { id: string; role: string }, bookingId: string,
  decision: "APPROVED" | "REJECTED", reason?: string) {
  assertRole(actor.role, ["VENUE_OWNER"]);
  return withDb(env.DATABASE_URL, (db) => decideRoomBooking(db, bookingId, actor.id, decision, reason));
}
export const refunds = (env: Bindings, actor: { id: string; role: string }, id: string) =>
  withDb(env.DATABASE_URL, (db) => listRefunds(db, id, actor.id, actor.role));
export async function sports(env: Bindings, actor: { id: string; role: string }) {
  assertRole(actor.role, ["ADMIN"]);
  return withDb(env.DATABASE_URL, (db) => listSportConfigs(db));
}
export async function configure(env: Bindings, actor: { id: string; role: string },
  code: string, input: { defaultDepositAmount?: number; cutoffMinutes?: number;
    settlementTimeoutMinutes?: number; holdMinutes?: number }) {
  assertRole(actor.role, ["ADMIN"]);
  return withDb(env.DATABASE_URL, (db) => configureSport(db, code, input));
}
export const slots = (env: Bindings) =>
  withDb(env.DATABASE_URL, (db) => availableSlots(db));
export const matches = (env: Bindings, filter: OpenMatchesQuery = {}, viewerId?: string) =>
  withDb(env.DATABASE_URL, (db) => {
    const day = filter.date ? vietnamDay(filter.date)! : null;
    return openRooms(db, new Date(), {
      sport: filter.sport,
      ...(day ? { start: day.start, end: day.end } : {}),
      ...(viewerId ? { viewerId } : {}),
    });
  });
export const bookings = (env: Bindings, actor: { id: string; role: string }, filter: OwnerBookingsQuery = {}) => {
  assertRole(actor.role, ["VENUE_OWNER"]);
  const day = filter.date ? vietnamDay(filter.date)! : null;
  return withDb(env.DATABASE_URL, (db) => ownerBookings(db, actor.id,
    day ? { start: day.start, end: day.end } : undefined));
};
export const bookingDetails = (env: Bindings, actor: { id: string; role: string }, id: string) => {
  assertRole(actor.role, ["VENUE_OWNER"]);
  return withDb(env.DATABASE_URL, (db) => getOwnerBooking(db, id, actor.id));
};
export const collectBookingPayment = (env: Bindings, actor: { id: string; role: string }, id: string,
  input: CollectPaymentInput) => {
  assertRole(actor.role, ["VENUE_OWNER"]);
  return withDb(env.DATABASE_URL, (db) => collectOwnerBookingPayment(db, id, actor.id, input));
};
export const cancelOwnerBookingById = (env: Bindings, actor: { id: string; role: string }, id: string,
  input: CancelOwnerBookingInput) => {
  assertRole(actor.role, ["VENUE_OWNER"]);
  return withDb(env.DATABASE_URL, async (db) => {
    const settings = await getAppliedSettings(db);
    return cancelOwnerBooking(db, id, actor.id, input, settings.bookingCancelCutoffHours);
  });
};
export const received = (env: Bindings, order: {
  orderCode: number; amount: number; currency: string; paymentLinkId: string; reference: string;
}) => withDb(env.DATABASE_URL, async (db) => {
  try {
    return await recordPayment(db, order);
  } catch (error) {
    if (error instanceof HTTPException && error.status === 404) {
      return recordTopupPayment(db, order);
    }
    throw error;
  }
});
export const closeDue = async (env: Bindings) => {
  if (env.DATABASE_URL && !(await hasDueRooms(env.DATABASE_URL))) {
    return { processed: 0, failed: 0 };
  }
  return withDb(env.DATABASE_URL, (db) => processDueRooms(db));
};
