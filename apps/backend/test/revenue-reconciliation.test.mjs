import assert from "node:assert/strict";
import { test } from "node:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import worker from "../dist/worker.js";
import { app } from "../dist/app.js";
import {
  SERVICE_FEE_RATE_BPS,
  computeServiceFee,
  currentVietnamMonth,
  monthRange,
  parsePeriodKey,
  periodBounds,
  periodKeyForVietnamInstant,
  statementCode,
} from "../dist/modules/venue/revenue/revenue.policy.js";
import {
  adminResolveSchema,
  adminStatementQuerySchema,
  partnerConfirmSchema,
  partnerDisputeSchema,
  revenueOverviewQuerySchema,
} from "../dist/modules/venue/revenue/revenue.schema.js";
import {
  aggregateVenueRevenue,
  confirmStatement,
  disputeStatement,
  insertStatementIfAbsent,
  listAdminStatements,
  resolveStatement,
} from "../dist/modules/venue/revenue/revenue.repository.js";
import {
  confirmRevenueStatement,
  disputeRevenueStatement,
  getRevenueOverview,
  listAdminRevenueStatements,
  resolveRevenueStatement,
} from "../dist/modules/venue/revenue/revenue.service.js";

const actorId = "11111111-1111-4111-8111-111111111111";
const otherUserId = "22222222-2222-4222-8222-222222222222";
const venueId = "66666666-6666-4666-8666-666666666666";
const statementId = "77777777-7777-4777-8777-777777777777";
const adminId = "88888888-8888-4888-8888-888888888888";

async function rejectsWithStatus(promise, status, message) {
  await assert.rejects(promise,
    (error) => error instanceof HTTPException && error.status === status, message);
}

function makeStatementRow(overrides = {}) {
  return {
    id: statementId,
    venueId,
    periodKey: "2026-12-H1",
    periodStart: new Date("2026-11-30T17:00:00.000Z"),
    periodEnd: new Date("2026-12-15T17:00:00.000Z"),
    bookingCount: 3,
    courtRevenue: 333333,
    serviceFeeRateBps: 500,
    serviceFee: 16667,
    reconciliationAmount: 316666,
    status: "PENDING_PARTNER_CONFIRMATION",
    partnerNote: null,
    partnerActionAt: null,
    partnerActionByUserId: null,
    disputeReason: null,
    disputedAt: null,
    resolution: null,
    resolutionNote: null,
    resolvedAt: null,
    resolvedByUserId: null,
    createdAt: new Date("2026-12-16T00:00:00.000Z"),
    updatedAt: new Date("2026-12-16T00:00:00.000Z"),
    ...overrides,
  };
}

test("half-month periods follow Asia/Ho_Chi_Minh boundaries including year rollover", () => {
  assert.equal(SERVICE_FEE_RATE_BPS, 500);
  assert.deepEqual(parsePeriodKey("2026-12-H1"), { year: 2026, month: 12, half: "H1" });
  for (const invalid of ["2026-12", "2026-13-H1", "2026-00-H2", "26-12-H1", "2026-12-H3"]) {
    assert.throws(() => parsePeriodKey(invalid), /Invalid reconciliation period/, invalid);
  }
  const h1 = periodBounds("2026-12-H1");
  assert.equal(h1.periodStart.toISOString(), "2026-11-30T17:00:00.000Z");
  assert.equal(h1.periodEnd.toISOString(), "2026-12-15T17:00:00.000Z");
  const h2 = periodBounds("2026-12-H2");
  assert.equal(h2.periodStart.toISOString(), "2026-12-15T17:00:00.000Z");
  assert.equal(h2.periodEnd.toISOString(), "2026-12-31T17:00:00.000Z");
  const month = monthRange("2026-12");
  assert.equal(month.monthStart.toISOString(), "2026-11-30T17:00:00.000Z");
  assert.equal(month.monthEndExclusive.toISOString(), "2026-12-31T17:00:00.000Z");
  assert.throws(() => monthRange("2026-13"), /Invalid reconciliation month/);

  assert.equal(periodKeyForVietnamInstant(new Date("2026-12-15T16:59:59.999Z")), "2026-12-H1");
  assert.equal(periodKeyForVietnamInstant(new Date("2026-12-15T17:00:00.000Z")), "2026-12-H2");
  assert.equal(periodKeyForVietnamInstant(new Date("2026-12-31T16:59:59.999Z")), "2026-12-H2");
  assert.equal(periodKeyForVietnamInstant(new Date("2026-12-31T17:00:00.000Z")), "2027-01-H1");
  assert.equal(currentVietnamMonth(new Date("2026-12-31T16:59:59.999Z")), "2026-12");
  assert.equal(currentVietnamMonth(new Date("2026-12-31T17:00:00.000Z")), "2027-01");
});

test("statement codes and 5% service fee rounding are deterministic", () => {
  assert.equal(statementCode("2026-12-H1"), "DS-1226-01");
  assert.equal(statementCode("2026-12-H2"), "DS-1226-02");
  assert.equal(statementCode("2027-01-H1"), "DS-0127-01");
  assert.equal(computeServiceFee(0), 0);
  assert.equal(computeServiceFee(120000), 6000);
  assert.equal(computeServiceFee(333333), 16667);
  assert.equal(computeServiceFee(10), 1);
  assert.equal(computeServiceFee(1), 0);
  for (const invalid of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => computeServiceFee(invalid), /Invalid court revenue/, String(invalid));
  }
});

test("revenue request schemas require a venue/month, dispute reason and return note", () => {
  assert.deepEqual(revenueOverviewQuerySchema.parse({ venueId, month: "2026-12" }),
    { venueId, month: "2026-12" });
  for (const payload of [
    { venueId, month: "2026-13" }, { venueId, month: "2026-00" },
    { venueId, month: "26-12" }, { venueId, month: "2026-12", extra: true },
    { venueId: "not-a-uuid", month: "2026-12" }, { month: "2026-12" },
  ]) {
    assert.equal(revenueOverviewQuerySchema.safeParse(payload).success, false, JSON.stringify(payload));
  }

  assert.deepEqual(partnerConfirmSchema.parse({}), {});
  assert.equal(partnerConfirmSchema.parse({ note: "  Đã kiểm tra  " }).note, "Đã kiểm tra");
  assert.equal(partnerConfirmSchema.safeParse({ note: "a".repeat(501) }).success, false);
  assert.equal(partnerConfirmSchema.safeParse({ note: 1 }).success, false);
  assert.equal(partnerConfirmSchema.safeParse({ status: "CONFIRMED" }).success, false);

  assert.equal(partnerDisputeSchema.parse({ reason: "  Sai số  " }).reason, "Sai số");
  for (const payload of [{}, { reason: "" }, { reason: "   " }, { reason: "a".repeat(501) },
    { reason: "Sai số", extra: true }]) {
    assert.equal(partnerDisputeSchema.safeParse(payload).success, false, JSON.stringify(payload));
  }
  assert.equal(partnerDisputeSchema.safeParse({ reason: "a".repeat(500) }).success, true);

  assert.equal(adminStatementQuerySchema.parse({}).status, undefined);
  assert.equal(adminStatementQuerySchema.parse({ status: "DISPUTED" }).status, "DISPUTED");
  assert.equal(adminStatementQuerySchema.safeParse({ status: "WRONG" }).success, false);
  assert.equal(adminStatementQuerySchema.safeParse({ status: "" }).success, false);
  assert.equal(adminStatementQuerySchema.safeParse({ status: "CONFIRMED", extra: 1 }).success, false);

  assert.equal(adminResolveSchema.parse({ action: "CONFIRM" }).action, "CONFIRM");
  assert.equal(adminResolveSchema.safeParse({ action: "CONFIRM", note: "  " }).success, true);
  assert.equal(adminResolveSchema.safeParse({ action: "CONFIRM", note: "a".repeat(501) }).success, false);
  assert.equal(adminResolveSchema.safeParse({ action: "RETURN" }).success, false);
  assert.equal(adminResolveSchema.safeParse({ action: "RETURN", note: "   " }).success, false);
  assert.equal(adminResolveSchema.parse({ action: "RETURN", note: "  Thiếu lượt  " }).note, "Thiếu lượt");
  assert.equal(adminResolveSchema.safeParse({ action: "REJECT" }).success, false);
  assert.equal(adminResolveSchema.safeParse({ action: "CONFIRM", extra: 1 }).success, false);
});

test("revenue aggregation filters MATCH + CONFIRMED bookings, groups by Vietnam half-month and parses numbers", async () => {
  let selectFields;
  let joins = 0;
  let whereClause;
  let groupArgs;
  const rows = [
    { half: "H1", bookingCount: "3", courtRevenue: "450000" },
    { half: "H2", bookingCount: "0", courtRevenue: "0" },
  ];
  const chain = {
    innerJoin() { joins += 1; return chain; },
    where(condition) { whereClause = condition; return chain; },
    groupBy(...args) { groupArgs = args; return Promise.resolve(rows); },
  };
  const db = { select(fields) { selectFields = fields; return { from: () => chain }; } };
  const monthStart = new Date("2026-11-30T17:00:00.000Z");
  const monthEndExclusive = new Date("2026-12-31T17:00:00.000Z");
  const result = await aggregateVenueRevenue(db, venueId, monthStart, monthEndExclusive);

  assert.equal(joins, 2);
  assert.equal(groupArgs.length, 1);
  const dialect = new PgDialect();
  const whereQuery = dialect.sqlToQuery(whereClause);
  assert.match(whereQuery.sql, /"venue_id" = \$/);
  assert.match(whereQuery.sql, /"booking_type" = \$/);
  assert.match(whereQuery.sql, /"status" = \$/);
  assert.match(whereQuery.sql, /"starts_at" >= \$/);
  assert.match(whereQuery.sql, /"starts_at" < \$/);
  assert.ok(whereQuery.params.includes(venueId));
  assert.ok(whereQuery.params.includes("MATCH"));
  assert.ok(whereQuery.params.includes("CONFIRMED"));
  assert.ok(whereQuery.params.includes(monthStart.toISOString()));
  assert.ok(whereQuery.params.includes(monthEndExclusive.toISOString()));
  assert.equal(whereQuery.params.filter((value) => value === "GUEST").length, 0);
  assert.equal(whereQuery.params.filter((value) => value === "PENDING_APPROVAL").length, 0);

  const halfQuery = dialect.sqlToQuery(selectFields.half);
  assert.match(halfQuery.sql, /AT TIME ZONE 'Asia\/Ho_Chi_Minh'/);
  assert.match(halfQuery.sql, /EXTRACT\(DAY FROM/);
  assert.match(halfQuery.sql, /<= 15 THEN 'H1' ELSE 'H2' END/);
  const countQuery = dialect.sqlToQuery(selectFields.bookingCount);
  assert.match(countQuery.sql, /CAST\(COUNT\(\*\) AS text\)/);
  const revenueQuery = dialect.sqlToQuery(selectFields.courtRevenue);
  assert.match(revenueQuery.sql, /ROUND\(COALESCE\(SUM\(/);
  assert.match(revenueQuery.sql, /"total_price"/);

  assert.deepEqual(result, [{ half: "H1", bookingCount: 3, courtRevenue: 450000 }]);
});

test("revenue aggregation rejects unsafe totals and unexpected period groups", async () => {
  function dbFor(rows) {
    const chain = {
      innerJoin() { return chain; },
      where() { return chain; },
      groupBy() { return Promise.resolve(rows); },
    };
    return { select: () => ({ from: () => chain }) };
  }
  await rejectsWithStatus(
    aggregateVenueRevenue(dbFor([{ half: "H1", bookingCount: "1", courtRevenue: "99999999999999999999" }]),
      venueId, new Date("2026-11-30T17:00:00.000Z"), new Date("2026-12-31T17:00:00.000Z")),
    500,
  );
  await rejectsWithStatus(
    aggregateVenueRevenue(dbFor([{ half: "H3", bookingCount: "1", courtRevenue: "100" }]),
      venueId, new Date("2026-11-30T17:00:00.000Z"), new Date("2026-12-31T17:00:00.000Z")),
    500,
  );
});

test("statement snapshot insert is idempotent on venue and period", async () => {
  let insertedTable;
  let insertedValues;
  let conflictConfig;
  const db = {
    insert(table) {
      insertedTable = table;
      return {
        values(values) {
          insertedValues = values;
          return {
            onConflictDoNothing(config) {
              conflictConfig = config;
              return { returning: async () => [{ id: statementId, ...values }] };
            },
          };
        },
      };
    },
  };
  const input = {
    venueId, periodKey: "2026-12-H1",
    periodStart: new Date("2026-11-30T17:00:00.000Z"),
    periodEnd: new Date("2026-12-15T17:00:00.000Z"),
    bookingCount: 3, courtRevenue: 333333, serviceFeeRateBps: 500,
    serviceFee: 16667, reconciliationAmount: 316666, status: "PENDING_PARTNER_CONFIRMATION",
  };
  const row = await insertStatementIfAbsent(db, input);
  assert.equal(row.id, statementId);
  assert.deepEqual(insertedValues, input);
  assert.equal(insertedTable[Symbol.for("drizzle:Name")], "reconciliation_statements");
  assert.deepEqual(conflictConfig.target.map((column) => column.name), ["venue_id", "period_key"]);
});

function mockStatementDb(row, { ownerId = actorId } = {}) {
  const state = { locks: [], updateValues: null, updateCalls: 0 };
  const tx = {
    execute: async (query) => { state.locks.push(query); },
    select: (fields) => {
      if (fields && "ownerId" in fields) {
        return {
          from: () => ({
            innerJoin: () => ({ where: async () => (row && ownerId ? [{ ownerId }] : []) }),
          }),
        };
      }
      return { from: () => ({ where: async () => (row ? [row] : []) }) };
    },
    update: () => ({
      set: (values) => {
        state.updateValues = values;
        return {
          where: () => ({
            returning: async () => {
              state.updateCalls += 1;
              return row ? [{ ...row, ...values }] : [];
            },
          }),
        };
      },
    }),
  };
  return { db: { transaction: (run) => run(tx) }, state };
}

test("partner confirmation locks the statement and only confirms pending statements", async () => {
  const pending = makeStatementRow({
    resolution: "RETURNED",
    resolutionNote: "Vui lòng đối chiếu lại",
    resolvedAt: new Date("2026-12-17T01:00:00.000Z"),
    resolvedByUserId: adminId,
  });
  const { db, state } = mockStatementDb(pending);
  const result = await confirmStatement(db, statementId, actorId, "  Đã kiểm tra sổ  ");
  assert.equal(state.updateCalls, 1);
  assert.equal(state.locks.length, 1);
  const lockQuery = new PgDialect().sqlToQuery(state.locks[0]);
  assert.match(lockQuery.sql, /FOR UPDATE/);
  assert.ok(lockQuery.params.includes(statementId));
  assert.equal(state.updateValues.status, "CONFIRMED");
  assert.equal(state.updateValues.partnerNote, "Đã kiểm tra sổ");
  assert.equal(state.updateValues.partnerActionByUserId, actorId);
  assert.ok(state.updateValues.partnerActionAt instanceof Date);
  assert.equal(state.updateValues.resolution, null);
  assert.equal(state.updateValues.resolutionNote, null);
  assert.equal(state.updateValues.resolvedAt, null);
  assert.equal(state.updateValues.resolvedByUserId, null);
  assert.ok(state.updateValues.updatedAt instanceof Date);
  assert.equal(result.status, "CONFIRMED");
  assert.equal(result.resolution, null);
  assert.equal(result.code, "DS-1226-01");

  const blankNote = await confirmStatement(mockStatementDb(pending).db, statementId, actorId, "   ");
  assert.equal(blankNote.partnerNote, null);
  assert.equal(blankNote.resolution, null);

  for (const status of ["DISPUTED", "CONFIRMED"]) {
    const denied = mockStatementDb(makeStatementRow({ status }));
    await rejectsWithStatus(confirmStatement(denied.db, statementId, actorId), 409, status);
    assert.equal(denied.state.locks.length, 1, status);
    assert.equal(denied.state.updateCalls, 0, status);
  }
  const foreign = mockStatementDb(pending, { ownerId: otherUserId });
  await rejectsWithStatus(confirmStatement(foreign.db, statementId, actorId), 404);
  assert.equal(foreign.state.locks.length, 0);
  assert.equal(foreign.state.updateCalls, 0);
  const missing = mockStatementDb(null);
  await rejectsWithStatus(confirmStatement(missing.db, statementId, actorId), 404);
  assert.equal(missing.state.updateCalls, 0);
});

test("partner dispute requires pending status, stores reason and clears stale confirmation note", async () => {
  const pending = makeStatementRow({
    partnerNote: "Ghi chú cũ",
    resolution: "RETURNED",
    resolutionNote: "Vui lòng đối chiếu lại",
    resolvedAt: new Date("2026-12-17T01:00:00.000Z"),
    resolvedByUserId: adminId,
  });
  const { db, state } = mockStatementDb(pending);
  const result = await disputeStatement(db, statementId, actorId, "  Thiếu 1 lượt đặt  ");
  assert.equal(state.updateCalls, 1);
  assert.equal(state.locks.length, 1);
  assert.equal(state.updateValues.status, "DISPUTED");
  assert.equal(state.updateValues.disputeReason, "Thiếu 1 lượt đặt");
  assert.equal(state.updateValues.partnerNote, null);
  assert.equal(state.updateValues.partnerActionByUserId, actorId);
  assert.equal(state.updateValues.resolution, null);
  assert.equal(state.updateValues.resolutionNote, null);
  assert.equal(state.updateValues.resolvedAt, null);
  assert.equal(state.updateValues.resolvedByUserId, null);
  assert.ok(state.updateValues.disputedAt instanceof Date);
  assert.ok(state.updateValues.partnerActionAt instanceof Date);
  assert.equal(result.status, "DISPUTED");
  assert.equal(result.resolution, null);
  assert.equal(result.code, "DS-1226-01");

  for (const status of ["DISPUTED", "CONFIRMED"]) {
    const denied = mockStatementDb(makeStatementRow({ status }));
    await rejectsWithStatus(disputeStatement(denied.db, statementId, actorId, "Sai số"), 409, status);
    assert.equal(denied.state.updateCalls, 0, status);
  }
  const foreign = mockStatementDb(pending, { ownerId: otherUserId });
  await rejectsWithStatus(disputeStatement(foreign.db, statementId, actorId, "Sai số"), 404);
  assert.equal(foreign.state.locks.length, 0);
  const missing = mockStatementDb(null);
  await rejectsWithStatus(disputeStatement(missing.db, statementId, actorId, "Sai số"), 404);
});

test("admin resolution only handles disputed statements and keeps snapshot amounts untouched", async () => {
  const disputed = makeStatementRow({
    status: "DISPUTED",
    disputeReason: "Thiếu 1 lượt đặt",
    disputedAt: new Date("2026-12-17T00:00:00.000Z"),
    partnerActionAt: new Date("2026-12-17T00:00:00.000Z"),
    partnerActionByUserId: actorId,
  });

  const confirmRun = mockStatementDb(disputed);
  const confirmed = await resolveStatement(
    confirmRun.db, statementId, adminId, "CONFIRM", "  Đã kiểm tra lại  ");
  assert.equal(confirmRun.state.locks.length, 1);
  assert.match(new PgDialect().sqlToQuery(confirmRun.state.locks[0]).sql, /FOR UPDATE/);
  assert.equal(confirmRun.state.updateValues.status, "CONFIRMED");
  assert.equal(confirmRun.state.updateValues.resolution, "CONFIRMED");
  assert.equal(confirmRun.state.updateValues.resolutionNote, "Đã kiểm tra lại");
  assert.equal(confirmRun.state.updateValues.resolvedByUserId, adminId);
  assert.equal("courtRevenue" in confirmRun.state.updateValues, false);
  assert.equal("serviceFee" in confirmRun.state.updateValues, false);
  assert.equal("reconciliationAmount" in confirmRun.state.updateValues, false);
  assert.equal("bookingCount" in confirmRun.state.updateValues, false);
  assert.equal(confirmed.status, "CONFIRMED");
  assert.equal(confirmed.resolution, "CONFIRMED");
  assert.equal(confirmed.disputeReason, "Thiếu 1 lượt đặt");
  assert.equal(confirmed.code, "DS-1226-01");

  const returnRun = mockStatementDb(disputed);
  const returned = await resolveStatement(
    returnRun.db, statementId, adminId, "RETURN", "  Vui lòng đối chiếu lại  ");
  assert.equal(returnRun.state.updateValues.status, "PENDING_PARTNER_CONFIRMATION");
  assert.equal(returnRun.state.updateValues.resolution, "RETURNED");
  assert.equal(returnRun.state.updateValues.resolutionNote, "Vui lòng đối chiếu lại");
  assert.equal(returned.status, "PENDING_PARTNER_CONFIRMATION");
  assert.equal(returned.resolution, "RETURNED");

  const returnNoNote = mockStatementDb(disputed);
  await rejectsWithStatus(resolveStatement(returnNoNote.db, statementId, adminId, "RETURN"), 400);
  assert.equal(returnNoNote.state.updateCalls, 0);

  for (const status of ["PENDING_PARTNER_CONFIRMATION", "CONFIRMED"]) {
    const denied = mockStatementDb(makeStatementRow({ status }));
    await rejectsWithStatus(resolveStatement(denied.db, statementId, adminId, "CONFIRM"), 409, status);
    assert.equal(denied.state.updateCalls, 0, status);
  }
  const missing = mockStatementDb(null);
  await rejectsWithStatus(resolveStatement(missing.db, statementId, adminId, "CONFIRM"), 404);
  assert.equal(missing.state.updateCalls, 0);
});

test("admin statement listing joins venue and owner and supports status filtering", async () => {
  const row = {
    ...makeStatementRow(),
    venueName: "Cụm sân Hải Châu",
    venueAreaName: "Hải Châu",
    venueCity: "Đà Nẵng",
    ownerEmail: "owner@example.com",
  };
  for (const status of [undefined, "DISPUTED"]) {
    let selectFields;
    let joins = 0;
    let whereClause;
    let orderArgs;
    let limitValue;
    const chain = {
      innerJoin() { joins += 1; return chain; },
      where(condition) { whereClause = condition; return chain; },
      orderBy(...args) { orderArgs = args; return chain; },
      limit(value) { limitValue = value; return Promise.resolve([row]); },
    };
    const db = { select(fields) { selectFields = fields; return { from: () => chain }; } };
    const result = await listAdminStatements(db, status);

    assert.equal(joins, 2);
    assert.equal(limitValue, 200);
    for (const key of ["id", "periodKey", "status", "courtRevenue", "serviceFee",
      "reconciliationAmount", "disputeReason", "resolution", "venueName", "ownerEmail"]) {
      assert.ok(key in selectFields, key);
    }
    assert.equal("code" in selectFields, false);
    assert.equal(result.length, 1);
    assert.equal(result[0].code, "DS-1226-01");
    assert.equal(result[0].venueName, "Cụm sân Hải Châu");
    assert.equal(result[0].ownerEmail, "owner@example.com");
    assert.ok(orderArgs.length >= 2);
    if (status) {
      const query = new PgDialect().sqlToQuery(whereClause);
      assert.match(query.sql, /"status" = \$/);
      assert.ok(query.params.includes("DISPUTED"));
    } else {
      assert.equal(whereClause, undefined);
    }
  }
});

function mockOverviewDb({ venue = { id: venueId, name: "Cụm sân Hải Châu" }, statements = [], aggregates = [] } = {}) {
  const state = {
    statements: new Map(statements.map((row) => [row.periodKey, row])),
    inserted: [],
    aggregateCalls: 0,
    aggregateWhere: null,
    historyCalls: 0,
  };
  let nextId = 1;
  const db = {
    select(fields) {
      if (fields && "address" in fields) {
        return {
          from: () => ({ where: () => ({ limit: async () => (venue ? [venue] : []) }) }),
        };
      }
      if (fields && "half" in fields) {
        return {
          from: () => {
            const chain = {
              innerJoin() { return chain; },
              where(condition) { state.aggregateWhere = condition; return chain; },
              groupBy() { state.aggregateCalls += 1; return Promise.resolve(aggregates); },
            };
            return chain;
          },
        };
      }
      return {
        from: () => ({
          where() {
            const periodRows = [...state.statements.values()];
            return {
              then(resolve, reject) {
                Promise.resolve(periodRows).then(resolve, reject);
              },
              orderBy() {
                state.historyCalls += 1;
                return {
                  limit: async () => [...state.statements.values()]
                    .sort((a, b) => b.periodStart.getTime() - a.periodStart.getTime()),
                };
              },
            };
          },
        }),
      };
    },
    insert() {
      return {
        values(values) {
          return {
            onConflictDoNothing() {
              return {
                returning: async () => {
                  state.inserted.push(values);
                  if (state.statements.has(values.periodKey)) return [];
                  const row = {
                    id: `statement-${nextId++}`,
                    ...values,
                    partnerNote: null,
                    partnerActionAt: null,
                    partnerActionByUserId: null,
                    disputeReason: null,
                    disputedAt: null,
                    resolution: null,
                    resolutionNote: null,
                    resolvedAt: null,
                    resolvedByUserId: null,
                    createdAt: new Date("2026-12-16T00:00:00.000Z"),
                    updatedAt: new Date("2026-12-16T00:00:00.000Z"),
                  };
                  state.statements.set(values.periodKey, row);
                  return [row];
                },
              };
            },
          };
        },
      };
    },
  };
  return { db, state };
}

test("overview lazily snapshots only ended periods with eligible bookings and returns month periods + history", async () => {
  const now = new Date("2026-12-20T00:00:00.000Z");
  const { db, state } = mockOverviewDb({
    aggregates: [
      { half: "H1", bookingCount: 3, courtRevenue: 333333 },
      { half: "H2", bookingCount: 5, courtRevenue: 999999 },
    ],
  });
  const result = await getRevenueOverview(
    db, { id: actorId, role: "VENUE_OWNER" }, { venueId, month: "2026-12" }, now);

  assert.equal(state.aggregateCalls, 1);
  assert.equal(state.inserted.length, 1);
  assert.equal(state.historyCalls, 1);
  const inserted = state.inserted[0];
  assert.equal(inserted.venueId, venueId);
  assert.equal(inserted.periodKey, "2026-12-H1");
  assert.equal(inserted.periodStart.toISOString(), "2026-11-30T17:00:00.000Z");
  assert.equal(inserted.periodEnd.toISOString(), "2026-12-15T17:00:00.000Z");
  assert.equal(inserted.bookingCount, 3);
  assert.equal(inserted.courtRevenue, 333333);
  assert.equal(inserted.serviceFeeRateBps, 500);
  assert.equal(inserted.serviceFee, 16667);
  assert.equal(inserted.reconciliationAmount, 316666);
  assert.equal(inserted.status, "PENDING_PARTNER_CONFIRMATION");

  const aggregateQuery = new PgDialect().sqlToQuery(state.aggregateWhere);
  assert.match(aggregateQuery.sql, /"booking_type" = \$/);
  assert.match(aggregateQuery.sql, /"status" = \$/);
  assert.ok(aggregateQuery.params.includes("MATCH"));
  assert.ok(aggregateQuery.params.includes("CONFIRMED"));

  assert.equal(result.venue.id, venueId);
  assert.equal(result.month, "2026-12");
  assert.equal(result.periods.length, 2);
  assert.equal(result.periods[0].periodKey, "2026-12-H1");
  assert.equal(result.periods[0].code, "DS-1226-01");
  assert.equal(result.periods[0].periodStart.toISOString(), "2026-11-30T17:00:00.000Z");
  assert.equal(result.periods[0].periodEnd.toISOString(), "2026-12-15T17:00:00.000Z");
  assert.equal(result.periods[0].ended, true);
  assert.equal(result.periods[0].statement.code, "DS-1226-01");
  assert.equal(result.periods[0].statement.status, "PENDING_PARTNER_CONFIRMATION");
  assert.equal(result.periods[0].statement.courtRevenue, 333333);
  assert.equal(result.periods[0].statement.serviceFee, 16667);
  assert.equal(result.periods[0].statement.reconciliationAmount, 316666);

  assert.equal(result.periods[1].periodKey, "2026-12-H2");
  assert.equal(result.periods[1].code, "DS-1226-02");
  assert.equal(result.periods[1].ended, false);
  assert.equal(result.periods[1].statement, null);
  assert.equal(result.history.length, 1);
  assert.equal(result.history[0].periodKey, "2026-12-H1");
  assert.equal(result.history[0].code, "DS-1226-01");
});

test("overview does not create statements for ended periods without eligible bookings", async () => {
  const now = new Date("2027-01-05T00:00:00.000Z");
  const { db, state } = mockOverviewDb({ aggregates: [] });
  const result = await getRevenueOverview(
    db, { id: actorId, role: "VENUE_OWNER" }, { venueId, month: "2026-12" }, now);
  assert.equal(state.aggregateCalls, 1);
  assert.equal(state.inserted.length, 0);
  assert.equal(result.periods.every((period) => period.ended && period.statement === null), true);
  assert.deepEqual(result.history, []);
});

test("overview never overwrites existing snapshots and skips aggregation when all ended periods exist", async () => {
  const now = new Date("2027-01-05T00:00:00.000Z");
  const h1 = makeStatementRow({ id: "statement-1", status: "CONFIRMED", partnerActionByUserId: actorId });
  const h2 = makeStatementRow({
    id: "statement-2",
    periodKey: "2026-12-H2",
    periodStart: new Date("2026-12-15T17:00:00.000Z"),
    periodEnd: new Date("2026-12-31T17:00:00.000Z"),
    courtRevenue: 200000, serviceFee: 10000, reconciliationAmount: 190000,
    status: "DISPUTED", disputeReason: "Sai phí",
  });
  const { db, state } = mockOverviewDb({ statements: [h1, h2], aggregates: [] });
  const result = await getRevenueOverview(
    db, { id: actorId, role: "VENUE_OWNER" }, { venueId, month: "2026-12" }, now);
  assert.equal(state.aggregateCalls, 0);
  assert.equal(state.inserted.length, 0);
  assert.equal(result.periods[0].statement.status, "CONFIRMED");
  assert.equal(result.periods[0].statement.courtRevenue, 333333);
  assert.equal(result.periods[1].statement.status, "DISPUTED");
  assert.equal(result.periods[1].statement.disputeReason, "Sai phí");
  assert.equal(result.history.length, 2);
  assert.equal(result.history[0].periodKey, "2026-12-H2");
  assert.equal(result.history[1].periodKey, "2026-12-H1");
});

test("overview rejects foreign or missing venues with 404 and non-owners with 403 before DB work", async () => {
  const { db, state } = mockOverviewDb({ venue: null, aggregates: [{ half: "H1", bookingCount: 1, courtRevenue: 100 }] });
  await rejectsWithStatus(getRevenueOverview(
    db, { id: otherUserId, role: "VENUE_OWNER" }, { venueId, month: "2026-12" },
    new Date("2027-01-05T00:00:00.000Z")), 404);
  assert.equal(state.aggregateCalls, 0);
  assert.equal(state.inserted.length, 0);

  for (const role of ["PLAYER", "ADMIN", "GUEST"]) {
    await rejectsWithStatus(getRevenueOverview(
      {}, { id: actorId, role }, { venueId, month: "2026-12" }), 403, role);
  }
});

test("revenue services enforce roles before DB work and wrap confirmations", async () => {
  const pending = makeStatementRow();
  const { db } = mockStatementDb(pending);
  const confirmed = await confirmRevenueStatement(
    db, { id: actorId, role: "VENUE_OWNER" }, statementId, "Đã kiểm tra");
  assert.equal(confirmed.statement.status, "CONFIRMED");
  assert.equal(confirmed.statement.code, "DS-1226-01");

  const forbidden = [
    ["ADMIN", (role) => confirmRevenueStatement({}, { id: actorId, role }, statementId)],
    ["PLAYER", (role) => disputeRevenueStatement({}, { id: actorId, role }, statementId, "Sai số")],
    ["VENUE_OWNER", (role) => listAdminRevenueStatements({}, { id: actorId, role })],
    ["PLAYER", (role) => resolveRevenueStatement({}, { id: actorId, role }, statementId, "CONFIRM")],
  ];
  for (const [role, run] of forbidden) {
    await rejectsWithStatus(run(role), 403, role);
  }
});

test("revenue endpoints require authentication in Node and Worker", async () => {
  const endpoints = [
    ["GET", `/revenue/overview?venueId=${venueId}&month=2026-12`],
    ["POST", `/revenue/statements/${statementId}/confirm`],
    ["POST", `/revenue/statements/${statementId}/dispute`],
    ["GET", "/admin/revenue/statements"],
    ["POST", `/admin/revenue/statements/${statementId}/resolve`],
  ];
  for (const [method, path] of endpoints) {
    const url = `https://sportsync.test${path}`;
    const request = () => new Request(url, {
      method,
      headers: { Origin: "https://sportsync.test", "Content-Type": "application/json" },
      ...(method === "GET" ? {} : { body: JSON.stringify({}) }),
    });
    for (const response of [
      await worker.fetch(request(), { AUTH_SECRET: "a".repeat(32) }),
      await app.fetch(request(), { AUTH_SECRET: "a".repeat(32) }),
    ]) {
      assert.equal(response.status, 401, `${method} ${path}`);
      assert.deepEqual(await response.json(), { error: "Authentication required" });
    }
  }
});
