import { HTTPException } from "hono/http-exception";
import type { Db } from "../../../db/client.js";
import {
  SERVICE_FEE_RATE_BPS,
  computeServiceFee,
  monthRange,
  periodBounds,
  statementCode,
  type StatementStatus,
} from "./revenue.policy.js";
import {
  aggregateVenueRevenue,
  confirmStatement,
  disputeStatement,
  findOwnedVenueForRevenue,
  findVenueStatementsForPeriods,
  insertStatementIfAbsent,
  listAdminStatements,
  listVenueStatementHistory,
  resolveStatement,
  serializeStatement,
} from "./revenue.repository.js";

export interface RevenueActor {
  id: string;
  role: string;
}

const HALVES = ["H1", "H2"] as const;

function assertRole(role: string, allowed: string[]) {
  if (!allowed.includes(role)) throw new HTTPException(403, { message: "Permission denied" });
}

export async function getRevenueOverview(
  db: Db,
  actor: RevenueActor,
  query: { venueId: string; month: string },
  now = new Date(),
) {
  assertRole(actor.role, ["VENUE_OWNER"]);
  const venue = await findOwnedVenueForRevenue(db, query.venueId, actor.id);
  if (!venue) throw new HTTPException(404, { message: "Venue not found" });

  const { monthStart, monthEndExclusive } = monthRange(query.month);
  const periods = HALVES.map((half) => {
    const periodKey = `${query.month}-${half}`;
    const bounds = periodBounds(periodKey);
    return {
      periodKey,
      half,
      periodStart: bounds.periodStart,
      periodEnd: bounds.periodEnd,
      ended: bounds.periodEnd.getTime() <= now.getTime(),
    };
  });
  const periodKeys = periods.map((period) => period.periodKey);

  let statements = await findVenueStatementsForPeriods(db, query.venueId, periodKeys);
  const existing = new Set(statements.map((row) => row.periodKey));
  const missing = new Set(
    periods
      .filter((period) => period.ended && !existing.has(period.periodKey))
      .map((period) => period.periodKey),
  );
  if (missing.size > 0) {
    const aggregates = await aggregateVenueRevenue(db, query.venueId, monthStart, monthEndExclusive);
    for (const aggregate of aggregates) {
      const periodKey = `${query.month}-${aggregate.half}`;
      if (!missing.has(periodKey) || aggregate.bookingCount <= 0) continue;
      const bounds = periodBounds(periodKey);
      const serviceFee = computeServiceFee(aggregate.courtRevenue);
      await insertStatementIfAbsent(db, {
        venueId: query.venueId,
        periodKey,
        periodStart: bounds.periodStart,
        periodEnd: bounds.periodEnd,
        bookingCount: aggregate.bookingCount,
        courtRevenue: aggregate.courtRevenue,
        serviceFeeRateBps: SERVICE_FEE_RATE_BPS,
        serviceFee,
        reconciliationAmount: aggregate.courtRevenue - serviceFee,
        status: "PENDING_PARTNER_CONFIRMATION",
      });
    }
    statements = await findVenueStatementsForPeriods(db, query.venueId, periodKeys);
  }

  const statementsByPeriod = new Map(
    statements.map((row) => [row.periodKey, serializeStatement(row)]),
  );
  const history = await listVenueStatementHistory(db, query.venueId);

  return {
    venue,
    month: query.month,
    periods: periods.map((period) => ({
      periodKey: period.periodKey,
      code: statementCode(period.periodKey),
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      ended: period.ended,
      statement: statementsByPeriod.get(period.periodKey) ?? null,
    })),
    history: history.map(serializeStatement),
  };
}

export async function confirmRevenueStatement(
  db: Db,
  actor: RevenueActor,
  statementId: string,
  note?: string,
) {
  assertRole(actor.role, ["VENUE_OWNER"]);
  return { statement: await confirmStatement(db, statementId, actor.id, note) };
}

export async function disputeRevenueStatement(
  db: Db,
  actor: RevenueActor,
  statementId: string,
  reason: string,
) {
  assertRole(actor.role, ["VENUE_OWNER"]);
  return { statement: await disputeStatement(db, statementId, actor.id, reason) };
}

export async function listAdminRevenueStatements(
  db: Db,
  actor: RevenueActor,
  status?: StatementStatus,
) {
  assertRole(actor.role, ["ADMIN"]);
  return { statements: await listAdminStatements(db, status) };
}

export async function resolveRevenueStatement(
  db: Db,
  actor: RevenueActor,
  statementId: string,
  action: "CONFIRM" | "RETURN",
  note?: string,
) {
  assertRole(actor.role, ["ADMIN"]);
  return { statement: await resolveStatement(db, statementId, actor.id, action, note) };
}
