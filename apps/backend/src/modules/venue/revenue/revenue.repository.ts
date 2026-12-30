import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { Db, Tx } from "../../../db/client.js";
import {
  courtBookings,
  courts,
  courtSlots,
  reconciliationStatements,
  users,
  venues,
} from "../../../db/schema/index.js";
import { statementCode, type StatementStatus } from "./revenue.policy.js";

type StatementRow = typeof reconciliationStatements.$inferSelect;

export const statementFields = {
  id: reconciliationStatements.id,
  venueId: reconciliationStatements.venueId,
  periodKey: reconciliationStatements.periodKey,
  periodStart: reconciliationStatements.periodStart,
  periodEnd: reconciliationStatements.periodEnd,
  bookingCount: reconciliationStatements.bookingCount,
  courtRevenue: reconciliationStatements.courtRevenue,
  serviceFeeRateBps: reconciliationStatements.serviceFeeRateBps,
  serviceFee: reconciliationStatements.serviceFee,
  reconciliationAmount: reconciliationStatements.reconciliationAmount,
  status: reconciliationStatements.status,
  partnerNote: reconciliationStatements.partnerNote,
  partnerActionAt: reconciliationStatements.partnerActionAt,
  partnerActionByUserId: reconciliationStatements.partnerActionByUserId,
  disputeReason: reconciliationStatements.disputeReason,
  disputedAt: reconciliationStatements.disputedAt,
  resolution: reconciliationStatements.resolution,
  resolutionNote: reconciliationStatements.resolutionNote,
  resolvedAt: reconciliationStatements.resolvedAt,
  resolvedByUserId: reconciliationStatements.resolvedByUserId,
  createdAt: reconciliationStatements.createdAt,
  updatedAt: reconciliationStatements.updatedAt,
} as const;

const venueFields = {
  id: venues.id,
  name: venues.name,
  address: venues.address,
  areaName: venues.areaName,
  city: venues.city,
  status: venues.status,
  createdAt: venues.createdAt,
};

export function serializeStatement(row: StatementRow) {
  return { ...row, code: statementCode(row.periodKey) };
}

function conflict(message: string): never {
  throw new HTTPException(409, { message });
}

function badRequest(message: string): never {
  throw new HTTPException(400, { message });
}

function notFound(): never {
  throw new HTTPException(404, { message: "Statement not found" });
}

function safeInteger(value: string | number, label: string): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new HTTPException(500, { message: `${label} is out of range` });
  }
  return number;
}

async function lockStatement(tx: Tx, statementId: string) {
  await tx.execute(sql`SELECT id FROM reconciliation_statements WHERE id = ${statementId} FOR UPDATE`);
}

export async function findOwnedVenueForRevenue(db: Db, venueId: string, ownerUserId: string) {
  const [venue] = await db.select(venueFields).from(venues)
    .where(and(eq(venues.id, venueId), eq(venues.ownerUserId, ownerUserId)))
    .limit(1);
  return venue;
}

export interface RevenueHalfAggregate {
  half: "H1" | "H2";
  bookingCount: number;
  courtRevenue: number;
}

export async function aggregateVenueRevenue(
  db: Db,
  venueId: string,
  monthStart: Date,
  monthEndExclusive: Date,
): Promise<RevenueHalfAggregate[]> {
  const half = sql<string>`CASE WHEN EXTRACT(DAY FROM (${courtSlots.startsAt} AT TIME ZONE 'Asia/Ho_Chi_Minh')) <= 15 THEN 'H1' ELSE 'H2' END`;
  const rows = await db.select({
    half,
    bookingCount: sql<string>`CAST(COUNT(*) AS text)`,
    courtRevenue: sql<string>`CAST(ROUND(COALESCE(SUM(${courtBookings.totalPrice}), 0)) AS text)`,
  }).from(courtBookings)
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .where(and(
      eq(courts.venueId, venueId),
      eq(courtBookings.bookingType, "MATCH"),
      eq(courtBookings.status, "CONFIRMED"),
      gte(courtSlots.startsAt, monthStart),
      lt(courtSlots.startsAt, monthEndExclusive),
    ))
    .groupBy(sql`1`);

  return rows.flatMap((row) => {
    if (row.half !== "H1" && row.half !== "H2") {
      throw new HTTPException(500, { message: "Unexpected reconciliation period group" });
    }
    const bookingCount = safeInteger(row.bookingCount, "Booking count");
    const courtRevenue = safeInteger(row.courtRevenue, "Court revenue");
    if (bookingCount === 0) return [];
    return [{ half: row.half, bookingCount, courtRevenue }];
  });
}

export async function insertStatementIfAbsent(
  db: Db,
  values: typeof reconciliationStatements.$inferInsert,
) {
  const [statement] = await db.insert(reconciliationStatements).values(values)
    .onConflictDoNothing({
      target: [reconciliationStatements.venueId, reconciliationStatements.periodKey],
    })
    .returning();
  return statement;
}

export async function findVenueStatementsForPeriods(db: Db, venueId: string, periodKeys: string[]) {
  return db.select().from(reconciliationStatements)
    .where(and(
      eq(reconciliationStatements.venueId, venueId),
      inArray(reconciliationStatements.periodKey, periodKeys),
    ));
}

export async function listVenueStatementHistory(db: Db, venueId: string, limit = 24) {
  return db.select().from(reconciliationStatements)
    .where(eq(reconciliationStatements.venueId, venueId))
    .orderBy(desc(reconciliationStatements.periodStart))
    .limit(limit);
}

export async function confirmStatement(
  db: Db,
  statementId: string,
  actorId: string,
  note?: string,
) {
  return db.transaction(async (tx) => {
    const [found] = await tx.select({ ownerId: venues.ownerUserId })
      .from(reconciliationStatements)
      .innerJoin(venues, eq(venues.id, reconciliationStatements.venueId))
      .where(eq(reconciliationStatements.id, statementId));
    if (!found || found.ownerId !== actorId) notFound();
    await lockStatement(tx, statementId);
    const [statement] = await tx.select().from(reconciliationStatements)
      .where(eq(reconciliationStatements.id, statementId));
    if (!statement) notFound();
    if (statement.status === "CONFIRMED") conflict("Statement is already confirmed");
    if (statement.status !== "PENDING_PARTNER_CONFIRMATION") {
      conflict("Statement is awaiting operations review");
    }
    const now = new Date();
    const [updated] = await tx.update(reconciliationStatements).set({
      status: "CONFIRMED",
      partnerNote: note?.trim() || null,
      partnerActionAt: now,
      partnerActionByUserId: actorId,
      resolution: null,
      resolutionNote: null,
      resolvedAt: null,
      resolvedByUserId: null,
      updatedAt: now,
    }).where(eq(reconciliationStatements.id, statementId)).returning();
    if (!updated) notFound();
    return serializeStatement(updated);
  });
}

export async function disputeStatement(
  db: Db,
  statementId: string,
  actorId: string,
  reason: string,
) {
  return db.transaction(async (tx) => {
    const [found] = await tx.select({ ownerId: venues.ownerUserId })
      .from(reconciliationStatements)
      .innerJoin(venues, eq(venues.id, reconciliationStatements.venueId))
      .where(eq(reconciliationStatements.id, statementId));
    if (!found || found.ownerId !== actorId) notFound();
    await lockStatement(tx, statementId);
    const [statement] = await tx.select().from(reconciliationStatements)
      .where(eq(reconciliationStatements.id, statementId));
    if (!statement) notFound();
    if (statement.status === "CONFIRMED") conflict("Statement is already confirmed");
    if (statement.status !== "PENDING_PARTNER_CONFIRMATION") {
      conflict("Statement is already awaiting operations review");
    }
    const now = new Date();
    const [updated] = await tx.update(reconciliationStatements).set({
      status: "DISPUTED",
      disputeReason: reason.trim(),
      disputedAt: now,
      partnerNote: null,
      partnerActionAt: now,
      partnerActionByUserId: actorId,
      resolution: null,
      resolutionNote: null,
      resolvedAt: null,
      resolvedByUserId: null,
      updatedAt: now,
    }).where(eq(reconciliationStatements.id, statementId)).returning();
    if (!updated) notFound();
    return serializeStatement(updated);
  });
}

export async function resolveStatement(
  db: Db,
  statementId: string,
  adminId: string,
  action: "CONFIRM" | "RETURN",
  note?: string,
) {
  return db.transaction(async (tx) => {
    await lockStatement(tx, statementId);
    const [statement] = await tx.select().from(reconciliationStatements)
      .where(eq(reconciliationStatements.id, statementId));
    if (!statement) notFound();
    if (statement.status !== "DISPUTED") conflict("Statement is not awaiting operations review");
    const trimmedNote = note?.trim() || null;
    if (action === "RETURN" && !trimmedNote) {
      badRequest("A note is required when returning a statement");
    }
    const confirming = action === "CONFIRM";
    const now = new Date();
    const [updated] = await tx.update(reconciliationStatements).set({
      status: confirming ? "CONFIRMED" : "PENDING_PARTNER_CONFIRMATION",
      resolution: confirming ? "CONFIRMED" : "RETURNED",
      resolutionNote: trimmedNote,
      resolvedAt: now,
      resolvedByUserId: adminId,
      updatedAt: now,
    }).where(eq(reconciliationStatements.id, statementId)).returning();
    if (!updated) notFound();
    return serializeStatement(updated);
  });
}

export async function listAdminStatements(db: Db, status?: StatementStatus) {
  const rows = await db.select({
    ...statementFields,
    venueName: venues.name,
    venueAreaName: venues.areaName,
    venueCity: venues.city,
    ownerEmail: users.email,
  }).from(reconciliationStatements)
    .innerJoin(venues, eq(venues.id, reconciliationStatements.venueId))
    .innerJoin(users, eq(users.id, venues.ownerUserId))
    .where(status ? eq(reconciliationStatements.status, status) : undefined)
    .orderBy(
      sql`CASE WHEN ${reconciliationStatements.status} = 'DISPUTED' THEN 0 ELSE 1 END`,
      desc(reconciliationStatements.periodStart),
      asc(venues.name),
    )
    .limit(200);
  return rows.map((row) => ({ ...row, code: statementCode(row.periodKey) }));
}
