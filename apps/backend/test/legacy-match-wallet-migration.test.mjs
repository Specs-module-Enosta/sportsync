import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";

const databaseUrl = process.env.TEST_DATABASE_URL;

test("legacy match and wallet columns are reconciled without narrowing current schemas", {
  skip: !databaseUrl && "Requires an isolated TEST_DATABASE_URL",
}, async () => {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(`
      CREATE TABLE match_rooms (id uuid PRIMARY KEY, max_level numeric(2, 1) NOT NULL);
      CREATE TABLE match_payments (id uuid PRIMARY KEY);
      CREATE TABLE wallet_transactions (
        id uuid PRIMARY KEY, to_wallet_id uuid NOT NULL
      );
    `);
    const migration = await readFile(
      new URL("../src/db/migrations/player/0010_restore_legacy_match_wallet_columns.sql", import.meta.url),
      "utf8",
    );
    for (const statement of migration.split("--> statement-breakpoint")) {
      if (statement.trim()) await client.query(statement);
    }
    for (const statement of migration.split("--> statement-breakpoint")) {
      if (statement.trim()) await client.query(statement);
    }
    const { rows: columns } = await client.query(`
      SELECT table_name, column_name, numeric_precision, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND ((table_name = 'match_rooms' AND column_name = 'max_level')
          OR (table_name = 'match_payments' AND column_name = 'method')
          OR (table_name = 'wallet_transactions' AND column_name IN ('match_payment_id', 'to_wallet_id')))
    `);
    assert.equal(columns.find((row) => row.column_name === "max_level")?.numeric_precision, 3);
    assert.equal(columns.find((row) => row.column_name === "match_payment_id")?.is_nullable, "YES");
    assert.equal(columns.find((row) => row.column_name === "to_wallet_id")?.is_nullable, "YES");
    assert.equal(columns.find((row) => row.column_name === "method")?.is_nullable, "NO");
    await client.query("INSERT INTO match_rooms VALUES ('00000000-0000-4000-8000-000000000001', 10)");
    const { rows: constraints } = await client.query(`
      SELECT convalidated FROM pg_constraint WHERE conrelid = 'wallet_transactions'::regclass
        AND conname = 'wallet_transactions_match_payment_id_match_payments_id_fk'
    `);
    assert.equal(constraints.length, 1);
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
});

test("reconciliation leaves an already up-to-date schema unchanged", {
  skip: !databaseUrl && "Requires an isolated TEST_DATABASE_URL",
}, async () => {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(`
      CREATE TABLE match_rooms (id uuid PRIMARY KEY, max_level numeric(4, 1) NOT NULL);
      CREATE TABLE match_payments (id uuid PRIMARY KEY, method varchar(20) DEFAULT 'PAYOS' NOT NULL);
      CREATE TABLE wallet_transactions (
        id uuid PRIMARY KEY, to_wallet_id uuid, match_payment_id uuid,
        CONSTRAINT wallet_transactions_match_payment_id_match_payments_id_fk
          FOREIGN KEY (match_payment_id) REFERENCES match_payments(id)
      );
    `);
    const migration = await readFile(
      new URL("../src/db/migrations/player/0010_restore_legacy_match_wallet_columns.sql", import.meta.url),
      "utf8",
    );
    for (const statement of migration.split("--> statement-breakpoint")) {
      if (statement.trim()) await client.query(statement);
    }
    const { rows: columns } = await client.query(`
      SELECT numeric_precision FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'match_rooms' AND column_name = 'max_level'
    `);
    assert.equal(columns[0].numeric_precision, 4);
    const { rows: constraints } = await client.query(`
      SELECT conname FROM pg_constraint WHERE conrelid = 'wallet_transactions'::regclass
        AND conname = 'wallet_transactions_match_payment_id_match_payments_id_fk'
    `);
    assert.equal(constraints.length, 1);
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
});

test("manual match migration relaxes legacy booking reference and can be reapplied", {
  skip: !databaseUrl && "Requires an isolated TEST_DATABASE_URL",
}, async () => {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("CREATE TABLE match_rooms (id uuid PRIMARY KEY, court_booking_id uuid NOT NULL)");
    const migration = await readFile(
      new URL("../src/db/migrations/player/0011_allow_legacy_manual_match.sql", import.meta.url),
      "utf8",
    );
    await client.query(migration);
    await client.query(migration);
    const { rows } = await client.query(`
      SELECT is_nullable FROM information_schema.columns WHERE table_schema = 'public'
        AND table_name = 'match_rooms' AND column_name = 'court_booking_id'
    `);
    assert.equal(rows[0].is_nullable, "YES");
    await client.query("INSERT INTO match_rooms (id) VALUES ('00000000-0000-4000-8000-000000000001')");
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
});
