import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

async function hasColumn(client, table, column) {
  const res = await client.query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2
     LIMIT 1`,
    [table, column],
  );
  return res.rows.length > 0;
}

async function isMigrationAlreadyAppliedInSchema(client, tag) {
  if (tag === "0000_baseline") {
    const res = await client.query(`SELECT to_regclass('public.venues') AS tbl`);
    return Boolean(res.rows[0]?.tbl);
  }
  if (tag === "player/0001_wallet_payment") {
    const [hasMethod, hasMatchPaymentId] = await Promise.all([
      hasColumn(client, "match_payments", "method"),
      hasColumn(client, "wallet_transactions", "match_payment_id"),
    ]);
    return hasMethod && hasMatchPaymentId;
  }
  if (tag === "venue/0002_venue_coordinates_and_match_formats") {
    const [hasFormats, hasLat, hasLng] = await Promise.all([
      hasColumn(client, "courts", "match_formats"),
      hasColumn(client, "venues", "latitude"),
      hasColumn(client, "venues", "longitude"),
    ]);
    return hasFormats && hasLat && hasLng;
  }
  return false;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return;

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const tableCheck = await client.query(`SELECT to_regclass('public.venues') AS tbl`);
    if (!tableCheck.rows[0]?.tbl) {
      // Fresh database: let drizzle-kit migrate run all migrations from 0000_baseline cleanly.
      return;
    }

    await client.query(`CREATE SCHEMA IF NOT EXISTS "drizzle"`);
    await client.query(`
      CREATE TABLE IF NOT EXISTS "drizzle"."__drizzle_migrations" (
        id serial PRIMARY KEY,
        hash text NOT NULL,
        created_at bigint
      )
    `);

    const migrationsDir = path.resolve("src/db/migrations");
    const journalPath = path.join(migrationsDir, "meta", "_journal.json");
    const journal = JSON.parse(fs.readFileSync(journalPath, "utf8"));

    for (const entry of journal.entries) {
      const sqlContent = fs.readFileSync(path.join(migrationsDir, `${entry.tag}.sql`), "utf8");
      const hash = crypto.createHash("sha256").update(sqlContent).digest("hex");

      const recorded = await client.query(
        `SELECT id FROM "drizzle"."__drizzle_migrations" WHERE hash = $1 OR created_at = $2 LIMIT 1`,
        [hash, entry.when],
      );
      if (recorded.rows.length > 0) continue;

      const alreadyInSchema = await isMigrationAlreadyAppliedInSchema(client, entry.tag);
      if (!alreadyInSchema) continue;

      if (entry.tag === "0000_baseline") {
        // Ensure additive baseline columns/tables added during monorepo squash exist on pre-monorepo DBs.
        await client.query(`
          ALTER TABLE "court_slots"
            ADD COLUMN IF NOT EXISTS "locked_at" timestamp with time zone,
            ADD COLUMN IF NOT EXISTS "lock_reason" varchar(255),
            ADD COLUMN IF NOT EXISTS "locked_by_user_id" uuid;
        `);
        await client.query(`
          CREATE TABLE IF NOT EXISTS "court_schedules" (
            "court_id" uuid PRIMARY KEY NOT NULL REFERENCES "public"."courts"("id"),
            "enabled" boolean DEFAULT false NOT NULL,
            "days" jsonb NOT NULL,
            "closed_dates" jsonb NOT NULL,
            "updated_at" timestamp with time zone DEFAULT now() NOT NULL
          );
        `);
      }

      await client.query(
        `INSERT INTO "drizzle"."__drizzle_migrations" ("hash", "created_at") VALUES ($1, $2)`,
        [hash, entry.when],
      );
      console.log(`Synced baseline migration record: ${entry.tag}`);
    }
  } finally {
    await client.end();
  }
}

await main();
