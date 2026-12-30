import assert from "node:assert/strict";
import test from "node:test";
import { Pool } from "@neondatabase/serverless";
import { summary } from "../dist/modules/player/wallets/wallets.service.js";

test("wallet summary uses one pool without top-ups and preserves the reconciliation path", async () => {
  const originalQuery = Pool.prototype.query;
  const originalEnd = Pool.prototype.end;
  const queries = [];
  let poolsClosed = 0;
  let hasCandidate = false;

  Pool.prototype.query = async function (config) {
    queries.push(config.text);
    if (config.text.includes('from "wallet_topups"') && config.text.includes("created_at") &&
        config.text.includes("interval '24 hours'")) {
      return {
        rows: hasCandidate
          ? [[
              "00000000-0000-4000-8000-000000000002",
              "00000000-0000-4000-8000-000000000001",
              10000, 123456789, "PENDING", null, null,
              new Date(Date.now() + 3_600_000), null, new Date(),
            ]]
          : [],
      };
    }
    if (config.text.includes('from "wallets"')) {
      return { rows: [[
        "00000000-0000-4000-8000-000000000003", "PERSONAL",
        "00000000-0000-4000-8000-000000000001", null,
        "25000.00", "ACTIVE", new Date(), null,
      ]] };
    }
    if (config.text.includes("coalesce(sum(")) return { rows: [["0"]] };
    return { rows: [] };
  };
  Pool.prototype.end = async function () {
    poolsClosed += 1;
  };

  try {
    const env = { DATABASE_URL: "postgresql://test@localhost/wallet_test" };
    const actor = { id: "00000000-0000-4000-8000-000000000001" };
    const current = await summary(env, actor);
    assert.equal(current.wallet.balance, 25000);
    assert.equal(current.pendingTopup, null);
    assert.equal(poolsClosed, 1);
    assert.equal(queries.length, 5); // candidates, wallet, pending top-up, transactions, monthly total

    hasCandidate = true;
    poolsClosed = 0;
    queries.length = 0;
    const pending = await summary(env, actor);
    assert.equal(pending.wallet.balance, 25000);
    assert.equal(poolsClosed, 2); // Re-read after the reconciliation attempt.
    assert.equal(queries.length, 5);
  } finally {
    Pool.prototype.query = originalQuery;
    Pool.prototype.end = originalEnd;
  }
});
