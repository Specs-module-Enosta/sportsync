import { HTTPException } from "hono/http-exception";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { createPaymentLink, getPaymentRequest } from "../matches/payos.js";
import {
  createTopup, getOwnedPendingTopup, getOwnedTopup, getSyncCandidateTopups, getWalletSummary,
  recordTopupPayment, saveTopupLink, topupView,
} from "./wallets.repository.js";
import { TOPUP_LINK_TTL_MS } from "./wallets.policy.js";
import { getAppliedSettings } from "../../system/settings/settings.service.js";

type Bindings = AppEnv["Bindings"];
type TopupRow = Awaited<ReturnType<typeof createTopup>>;
function paymentConfig(env: Bindings) {
  return {
    clientId: env.PAYOS_CLIENT_ID, apiKey: env.PAYOS_API_KEY,
    checksumKey: env.PAYOS_CHECKSUM_KEY, apiUrl: env.PAYOS_API_URL,
    returnUrl: env.PAYOS_RETURN_URL, cancelUrl: env.PAYOS_CANCEL_URL,
  };
}
async function attachLink(env: Bindings, topup: TopupRow) {
  if (topup.checkoutUrl && topup.qrCode) return topup;
  const link = await createPaymentLink(paymentConfig(env), topup.orderCode, topup.amount, topup.expiresAt);
  const saved = await withDb(env.DATABASE_URL, (db) => saveTopupLink(db, topup.id, link));
  if (!saved) throw new HTTPException(409, { message: "Payment is not pending" });
  return saved;
}

/**
 * Server-side reconciliation for local/webhook-less environments: ask PayOS's
 * authenticated merchant API for the order status and pass a confirmed PAID
 * order through the same idempotent crediting path as the signed webhook.
 * The client never provides paid status, amount, or reference.
 */
async function syncTopup(env: Bindings, topup: {
  orderCode: number; status: string; checkoutUrl: string | null;
}) {
  if (!topup.checkoutUrl || !["PENDING", "EXPIRED"].includes(topup.status.toUpperCase())) return;
  const provider = await getPaymentRequest(paymentConfig(env), topup.orderCode);
  if (!provider.paid) return;
  await withDb(env.DATABASE_URL, (db) => recordTopupPayment(db, {
    orderCode: provider.orderCode, amount: provider.amount, amountPaid: provider.amountPaid,
    currency: "VND", paymentLinkId: provider.paymentLinkId, reference: provider.reference,
  }));
}

export async function summary(env: Bindings, actor: { id: string }) {
  const { candidates, current } = await withDb(env.DATABASE_URL, async (db) => {
    const candidates = await getSyncCandidateTopups(db, actor.id);
    return {
      candidates,
      current: candidates.length ? null : await getWalletSummary(db, actor.id),
    };
  });
  if (current) return current;
  for (const candidate of candidates) {
    try {
      await syncTopup(env, candidate);
    } catch {
      // Keep serving the stored balance; the signed webhook or a later check can settle it.
    }
  }
  return withDb(env.DATABASE_URL, (db) => getWalletSummary(db, actor.id));
}

export async function create(env: Bindings, actor: { id: string }, input: { amount: number }) {
  const topup = await withDb(env.DATABASE_URL, async (db) => {
    const settings = await getAppliedSettings(db);
    const ttlMs = settings.paymentTimeoutMinutes
      ? settings.paymentTimeoutMinutes * 60_000
      : TOPUP_LINK_TTL_MS;
    return createTopup(db, actor.id, input.amount, new Date(Date.now() + ttlMs));
  });
  try {
    return { topup: topupView(await attachLink(env, topup)) };
  } catch {
    // The pending top-up remains recoverable through the retry-link endpoint.
    return { topup: topupView(topup), paymentProviderUnavailable: true };
  }
}

export async function getTopup(env: Bindings, actor: { id: string }, id: string) {
  const current = await withDb(env.DATABASE_URL, (db) => getOwnedTopup(db, id, actor.id));
  try {
    await syncTopup(env, current);
  } catch {
    // Return the stored state; the signed webhook or a later check can settle it.
  }
  const topup = await withDb(env.DATABASE_URL, (db) => getOwnedTopup(db, id, actor.id));
  return { topup };
}

export async function link(env: Bindings, actor: { id: string }, id: string) {
  const topup = await withDb(env.DATABASE_URL, (db) => getOwnedPendingTopup(db, id, actor.id));
  return { topup: topupView(await attachLink(env, topup)) };
}
