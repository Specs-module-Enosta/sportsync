import { and, desc, eq, gt, or, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { Db, Tx } from "../../../db/client.js";
import {
  users, walletTopupWebhooks, walletTopups, walletTransactions, wallets,
} from "../../../db/schema/index.js";
import { createNotification } from "../../system/notifications/notifications.service.js";
import { evaluateTopupPayment, topupDescription } from "./wallets.policy.js";

const PENDING = "PENDING";

function notFound(): never {
  throw new HTTPException(404, { message: "Top-up not found" });
}
function conflict(message: string): never {
  throw new HTTPException(409, { message });
}
function orderCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return bytes.reduce((number, byte) => number * 256 + byte, 0);
}

export function topupView(row: Pick<typeof walletTopups.$inferSelect,
  "id" | "amount" | "orderCode" | "status" | "checkoutUrl" | "qrCode" |
  "expiresAt" | "paidAt" | "createdAt">) {
  return {
    id: row.id, amount: row.amount, orderCode: row.orderCode, status: row.status,
    checkoutUrl: row.checkoutUrl, qrCode: row.qrCode, expiresAt: row.expiresAt,
    paidAt: row.paidAt, createdAt: row.createdAt, description: topupDescription(row.orderCode),
  };
}

async function ensureWallet(tx: Tx, userId: string) {
  let [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId));
  if (!wallet) {
    [wallet] = await tx.insert(wallets).values({ userId, walletType: "PERSONAL" })
      .onConflictDoNothing({ target: wallets.userId }).returning();
    if (!wallet) [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, userId));
  }
  if (!wallet) conflict("Wallet is unavailable");
  return wallet;
}

export async function debitWallet(tx: Tx, input: {
  userId: string; amount: number; transactionType: string; description: string;
  matchParticipantId?: string | null; courtBookingId?: string | null; matchPaymentId?: string | null;
}) {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) conflict("Invalid payment amount");
  await tx.execute(sql`SELECT id FROM wallets WHERE user_id = ${input.userId} FOR UPDATE`);
  const wallet = await ensureWallet(tx, input.userId);
  if (wallet.status !== "ACTIVE") conflict("Wallet is not active");
  const balance = Number(wallet.balance);
  if (!Number.isFinite(balance) || balance < input.amount) conflict("Insufficient wallet balance");
  const now = new Date();
  await tx.update(wallets).set({
    balance: sql`${wallets.balance} - ${input.amount}`, updatedAt: now,
  }).where(eq(wallets.id, wallet.id));
  await tx.insert(walletTransactions).values({
    fromWalletId: wallet.id, initiatedByUserId: input.userId,
    matchParticipantId: input.matchParticipantId ?? null,
    courtBookingId: input.courtBookingId ?? null,
    matchPaymentId: input.matchPaymentId ?? null,
    transactionType: input.transactionType, amount: String(input.amount), status: "COMPLETED",
    description: input.description, completedAt: now,
  });
  return { walletId: wallet.id, balance: balance - input.amount };
}

export async function creditWallet(tx: Tx, input: {
  userId: string; amount: number; transactionType: string; description: string;
  matchParticipantId?: string | null; courtBookingId?: string | null; matchPaymentId?: string | null;
}) {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) conflict("Invalid payment amount");
  await tx.execute(sql`SELECT id FROM wallets WHERE user_id = ${input.userId} FOR UPDATE`);
  const wallet = await ensureWallet(tx, input.userId);
  if (wallet.status !== "ACTIVE") conflict("Wallet is not active");
  const balance = Number(wallet.balance);
  if (!Number.isFinite(balance)) conflict("Wallet is unavailable");
  const now = new Date();
  await tx.update(wallets).set({
    balance: sql`${wallets.balance} + ${input.amount}`, updatedAt: now,
  }).where(eq(wallets.id, wallet.id));
  await tx.insert(walletTransactions).values({
    toWalletId: wallet.id, initiatedByUserId: input.userId,
    matchParticipantId: input.matchParticipantId ?? null,
    courtBookingId: input.courtBookingId ?? null,
    matchPaymentId: input.matchPaymentId ?? null,
    transactionType: input.transactionType, amount: String(input.amount), status: "COMPLETED",
    description: input.description.slice(0, 255), completedAt: now,
  });
  return { walletId: wallet.id, balance: balance + input.amount };
}

export async function getWalletSummary(db: Db, userId: string) {
  const now = new Date();
  const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
  const [pending] = await db.select().from(walletTopups).where(and(
    eq(walletTopups.userId, userId), eq(walletTopups.status, PENDING),
    gt(walletTopups.expiresAt, now))).orderBy(desc(walletTopups.createdAt)).limit(1);
  const pendingTopup = pending ? topupView(pending) : null;
  if (!wallet) {
    return {
      wallet: { id: null, balance: 0, currency: "VND", totalTopupThisMonth: 0 },
      pendingTopup, transactions: [],
    };
  }
  const rows = await db.select().from(walletTransactions)
    .where(or(eq(walletTransactions.toWalletId, wallet.id), eq(walletTransactions.fromWalletId, wallet.id)))
    .orderBy(desc(walletTransactions.createdAt)).limit(100);
  const transactions = rows.map((row) => ({
    id: row.id, transactionType: row.transactionType,
    direction: row.toWalletId === wallet.id ? "CREDIT" : "DEBIT",
    amount: Number(row.amount), status: row.status, description: row.description,
    createdAt: row.createdAt, completedAt: row.completedAt,
  }));
  const [monthly] = await db.select({ total: sql<string>`coalesce(sum(${walletTransactions.amount}), 0)` })
    .from(walletTransactions).where(and(
      eq(walletTransactions.toWalletId, wallet.id),
      eq(walletTransactions.transactionType, "TOPUP"),
      eq(walletTransactions.status, "COMPLETED"),
      sql`${walletTransactions.completedAt} >= date_trunc('month', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh'`,
    ));
  return {
    wallet: {
      id: wallet.id, balance: Number(wallet.balance), currency: "VND",
      totalTopupThisMonth: Number(monthly?.total ?? 0),
    },
    pendingTopup, transactions,
  };
}

export async function createTopup(db: Db, userId: string, amount: number, expiresAt: Date) {
  const [row] = await db.insert(walletTopups).values({
    userId, amount, orderCode: orderCode(), status: PENDING, expiresAt,
  }).returning();
  return row;
}

export async function getOwnedTopup(db: Db, id: string, userId: string) {
  const [row] = await db.select().from(walletTopups)
    .where(and(eq(walletTopups.id, id), eq(walletTopups.userId, userId)));
  if (!row) notFound();
  return topupView(row);
}

export async function getSyncCandidateTopups(db: Db, userId: string) {
  return db.select().from(walletTopups).where(and(
    eq(walletTopups.userId, userId), eq(walletTopups.status, PENDING),
    sql`${walletTopups.createdAt} > now() - interval '24 hours'`,
  )).orderBy(desc(walletTopups.createdAt)).limit(5);
}

export async function getOwnedPendingTopup(db: Db, id: string, userId: string) {
  const [row] = await db.select().from(walletTopups)
    .where(and(eq(walletTopups.id, id), eq(walletTopups.userId, userId)));
  if (!row) notFound();
  if (row.status !== PENDING) conflict("Payment is not pending");
  if (row.expiresAt <= new Date()) conflict("Payment link expired");
  return row;
}

export async function saveTopupLink(db: Db, id: string, link: { checkoutUrl: string; qrCode: string }) {
  const [row] = await db.update(walletTopups).set(link)
    .where(and(eq(walletTopups.id, id), eq(walletTopups.status, PENDING))).returning();
  return row ?? null;
}

export async function recordTopupPayment(db: Db, order: {
  orderCode: number; amount: number; currency: string; paymentLinkId: string; reference: string;
  amountPaid?: number;
}) {
  const [candidate] = await db.select({ id: walletTopups.id }).from(walletTopups)
    .where(eq(walletTopups.orderCode, order.orderCode));
  if (!candidate) throw new HTTPException(404, { message: "Payment not found" });
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM wallet_topups WHERE id = ${candidate.id} FOR UPDATE`);
    const [topup] = await tx.select().from(walletTopups).where(eq(walletTopups.id, candidate.id));
    if (!topup) throw new HTTPException(404, { message: "Payment not found" });
    const decision = evaluateTopupPayment({ topup, order });
    if (decision === "NOT_PENDING") conflict("Payment is not pending");
    const now = new Date();
    const needsReview = decision === "NEEDS_RECONCILIATION";
    const [event] = await tx.insert(walletTopupWebhooks).values({
      topupId: topup.id, eventKey: `${topup.id}:${order.reference}`,
      amount: order.amount, status: needsReview ? "NEEDS_RECONCILIATION" : "PROCESSED",
      processedAt: needsReview ? null : now,
    }).onConflictDoNothing({ target: walletTopupWebhooks.eventKey }).returning();
    if (!event) return { received: true, duplicate: true };
    if (needsReview) {
      const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "ADMIN"));
      for (const admin of admins) {
        await createNotification(tx, {
          userId: admin.id, type: "PAYMENT_RECONCILIATION", category: "PAYMENT", title: "Thông báo thanh toán",
          body: `Giao dịch nạp ví PayOS cần đối soát: ${event.id}.`,
          entityType: "WALLET_TOPUP", entityId: topup.id,
          targetUrl: "/quan-tri/giao-dich-hoan-tien",
          dedupeKey: `wallet-topup:reconciliation:${event.id}:${admin.id}`,
        });
      }
      return { received: true, needsReconciliation: true };
    }
    const wallet = await ensureWallet(tx, topup.userId);
    await tx.update(wallets).set({
      balance: sql`${wallets.balance} + ${topup.amount}`, updatedAt: now,
    }).where(eq(wallets.id, wallet.id));
    await tx.insert(walletTransactions).values({
      toWalletId: wallet.id, initiatedByUserId: topup.userId,
      transactionType: "TOPUP", amount: String(topup.amount), status: "COMPLETED",
      description: `PayOS top-up ${topup.orderCode}`, completedAt: now,
    });
    await tx.update(walletTopups).set({ status: "PAID", paidAt: now })
      .where(eq(walletTopups.id, topup.id));
    await createNotification(tx, {
      userId: topup.userId, type: "TOPUP", category: "WALLET", title: "Nạp tiền thành công",
      body: `Đã cộng ${topup.amount} VND vào ví từ PayOS (${topupDescription(topup.orderCode)}).`,
      entityType: "WALLET_TOPUP", entityId: topup.id,
      targetUrl: "/nguoi-choi/giao-dich-cua-toi",
      dedupeKey: `wallet-topup:paid:${topup.id}`,
    });
    return { received: true, duplicate: false };
  });
}
