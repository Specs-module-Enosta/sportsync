import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../../../types.js";
import {
  cancelOwnerBookingSchema, collectBookingPaymentSchema, createGuestBookingSchema, createMatchSchema,
  decisionSchema, matchIdSchema, openMatchesQuerySchema, ownerBookingsQuerySchema, reasonSchema,
  sportConfigSchema, walletPaymentSchema, webhookSchema,
} from "./matches.schema.js";
import { verifyWebhook } from "./payos.js";
import * as service from "./matches.service.js";
import { schedulePendingNotificationDispatch } from "../../system/notifications/fcm.service.js";

type C = Context<AppEnv>;
function user(c: C) { return c.get("authUser"); }
function schedulePush(c: C) {
  try {
    const context = (c as unknown as { executionCtx?: { waitUntil(promise: Promise<unknown>): void } }).executionCtx;
    schedulePendingNotificationDispatch(c.env, context);
  } catch { schedulePendingNotificationDispatch(c.env); }
}
function id(c: C) {
  const parsed = matchIdSchema.safeParse(c.req.param("id"));
  if (!parsed.success) throw new HTTPException(400, { message: "Invalid id" });
  return parsed.data;
}
async function json<T>(c: C, schema: { safeParse(value: unknown):
  { success: true; data: T } | { success: false } }) {
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) throw new HTTPException(400, { message: "Validation failed" });
  return parsed.data;
}
export async function createMatch(c: C) {
  const input = await json(c, createMatchSchema);
  const result = await service.create(c.env, user(c), input);
  schedulePush(c);
  return c.json(result, 201);
}
export async function listMatches(c: C) {
  const params = new URL(c.req.url).searchParams;
  const allowed = new Set(["sport", "date"]);
  if ([...params.keys()].some((key) => !allowed.has(key) || params.getAll(key).length !== 1)) {
    return c.json({ error: "Invalid query" }, 400);
  }
  const parsed = openMatchesQuerySchema.safeParse(Object.fromEntries(params));
  if (!parsed.success) return c.json({ error: "Invalid query" }, 400);
  return c.json(await service.matches(c.env, parsed.data, user(c).id));
}
export async function listSlots(c: C) {
  return c.json(await service.slots(c.env));
}
export async function listBookings(c: C) {
  const params = new URL(c.req.url).searchParams;
  if ([...params.keys()].some((key) => key !== "date" || params.getAll(key).length !== 1)) {
    return c.json({ error: "Invalid query" }, 400);
  }
  const parsed = ownerBookingsQuerySchema.safeParse(Object.fromEntries(params));
  if (!parsed.success) return c.json({ error: "Invalid query" }, 400);
  return c.json(await service.bookings(c.env, user(c), parsed.data));
}
export async function getBooking(c: C) {
  return c.json(await service.bookingDetails(c.env, user(c), id(c)));
}
export async function collectBookingPayment(c: C) {
  const input = await json(c, collectBookingPaymentSchema);
  const result = await service.collectBookingPayment(c.env, user(c), id(c), input);
  return c.json(result);
}
export async function cancelOwnerBooking(c: C) {
  const input = await json(c, cancelOwnerBookingSchema);
  const result = await service.cancelOwnerBookingById(c.env, user(c), id(c), input);
  schedulePush(c);
  return c.json(result);
}
export async function createGuestBooking(c: C) {
  const input = await json(c, createGuestBookingSchema);
  const booking = await service.createGuestBooking(c.env, user(c), input);
  return c.json({ booking }, 201);
}
export async function getMatch(c: C) {
  const result = await service.details(c.env, user(c).id, id(c));
  schedulePush(c);
  return c.json(result);
}
export async function joinMatch(c: C) {
  return c.json(await service.join(c.env, user(c), id(c)), 201);
}
export async function issuePaymentLink(c: C) {
  const result = await service.link(c.env, user(c), id(c), "DEPOSIT");
  schedulePush(c);
  return c.json(result);
}
export async function issueSettlement(c: C) {
  const result = await service.link(c.env, user(c), id(c), "SETTLEMENT");
  schedulePush(c);
  return c.json(result);
}
export async function payMatchWithWallet(c: C) {
  const input = await json(c, walletPaymentSchema);
  const result = await service.payWithWallet(c.env, user(c), id(c), input.kind);
  schedulePush(c);
  return c.json(result);
}
export async function withdrawMatch(c: C) {
  const result = await service.withdraw(c.env, user(c).id, id(c));
  schedulePush(c);
  return c.json(result);
}
export async function cancelMatch(c: C) {
  const result = await service.cancel(c.env, user(c), id(c), (await json(c, reasonSchema)).reason);
  schedulePush(c);
  return c.json(result);
}
export async function decideBooking(c: C) {
  const input = await json(c, decisionSchema);
  const result = await service.decide(c.env, user(c), id(c), input.decision, input.reason);
  schedulePush(c);
  return c.json(result);
}
export async function getRefunds(c: C) {
  return c.json(await service.refunds(c.env, user(c), id(c)));
}
export async function listSportConfigs(c: C) {
  return c.json({ sports: await service.sports(c.env, user(c)) });
}
export async function updateSportConfig(c: C) {
  const input = await json(c, sportConfigSchema);
  const code = c.req.param("code");
  if (!code || !/^[A-Z_]{2,30}$/.test(code)) throw new HTTPException(400, { message: "Invalid sport code" });
  return c.json({ sport: await service.configure(c.env, user(c), code, input) });
}
export async function receiveWebhook(c: C) {
  const input = await json(c, webhookSchema);
  if (!(await verifyWebhook(c.env.PAYOS_CHECKSUM_KEY, input.data, input.signature))) {
    throw new HTTPException(401, { message: "Invalid webhook signature" });
  }
  if (!input.success || input.code !== "00" || input.data.code !== "00") {
    return c.json({ received: true, ignored: true });
  }
  // PayOS sends this documented signed sample while registering a webhook URL.
  // Never count it as a customer's payment.
  if (input.data.orderCode === 123 && input.data.amount === 3000 &&
      input.data.reference === "TF230204212323") {
    return c.json({ received: true, test: true });
  }
  const result = await service.received(c.env, input.data);
  schedulePush(c);
  return c.json(result);
}
