import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { getTableColumns } from "drizzle-orm";
import { matchRooms } from "../dist/db/schema/matches.js";
import { users } from "../dist/db/schema/users.js";

const migrations = fileURLToPath(new URL("../src/db/migrations/", import.meta.url));
const metadata = fileURLToPath(new URL("../src/db/migrations/meta/", import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

test("baseline migration creates the full schema including profile and match location columns", () => {
  const journal = readJson(`${metadata}_journal.json`);
  const files = readdirSync(migrations).filter((name) => name.endsWith(".sql")).sort();
  assert.deepEqual(files, journal.entries.map((entry) => `${entry.tag}.sql`).sort());
  for (const file of files) {
    assert.doesNotMatch(readFileSync(`${migrations}${file}`, "utf8"),
      /DROP\s+(TABLE|SCHEMA|COLUMN)|TRUNCATE|DELETE\s+FROM/i);
  }
  const sql = readFileSync(`${migrations}0000_baseline.sql`, "utf8");
  assert.doesNotMatch(sql,
    /DROP\s+(TABLE|SCHEMA|COLUMN)|TRUNCATE|DELETE\s+FROM/i);
  const walletSql = readFileSync(`${migrations}0001_wallet_payment.sql`, "utf8");
  assert.doesNotMatch(walletSql,
    /DROP\s+(TABLE|SCHEMA|COLUMN)|TRUNCATE|DELETE\s+FROM/i);
  assert.match(walletSql, /ALTER TABLE "wallet_transactions" ALTER COLUMN "to_wallet_id" DROP NOT NULL/);
  assert.match(walletSql, /ALTER TABLE "match_payments" ADD COLUMN "method" varchar\(20\) DEFAULT 'PAYOS' NOT NULL/);
  assert.match(walletSql, /ALTER TABLE "wallet_transactions" ADD COLUMN "match_payment_id" uuid/);
  for (const column of ["display_name", "bio", "ready_to_play"]) {
    assert.match(sql, new RegExp(`"${column}"`));
  }
  for (const column of [
    "location_type", "sport_id", "location_name", "location_address", "starts_at", "ends_at",
    "team_name", "description", "play_type", "level",
  ]) {
    assert.match(sql, new RegExp(`"${column}"`));
  }
  assert.match(sql, /"court_booking_id" uuid,\r?\n/);

  const formatSql = readFileSync(`${migrations}0002_venue_coordinates_and_match_formats.sql`, "utf8");
  assert.match(formatSql, /ALTER TABLE "courts" ADD COLUMN "match_formats"/);
  assert.match(formatSql, /ALTER TABLE "venues" ADD COLUMN "latitude" double precision/);
  assert.match(formatSql, /ALTER TABLE "venues" ADD COLUMN "longitude" double precision/);
  const chatSql = readFileSync(`${migrations}0003_brief_fat_cobra.sql`, "utf8");
  assert.match(chatSql, /CREATE TABLE "team_messages"/);
  assert.match(chatSql, /CREATE TABLE "team_chat_reads"/);
  assert.equal(journal.entries.length, 5);
  assert.deepEqual(journal.entries.map((entry) => entry.idx), [0, 1, 2, 3, 4]);
  assert.equal(journal.entries[0].tag, "0000_baseline");
  assert.equal(journal.entries[1].tag, "0001_wallet_payment");
  assert.equal(journal.entries[2].tag, "0002_venue_coordinates_and_match_formats");
  assert.equal(journal.entries[3].tag, "0003_brief_fat_cobra");
  assert.equal(journal.entries[4].tag, "0004_backfill_user_wallets");
  const snapshots = readdirSync(metadata).filter((name) => name.endsWith("_snapshot.json")).sort();
  assert.deepEqual(snapshots, [
    "0000_snapshot.json", "0001_snapshot.json", "0002_snapshot.json",
    "0003_snapshot.json", "0004_snapshot.json",
  ]);
  const backfillSnapshot = readJson(`${metadata}0004_snapshot.json`);
  assert.equal(backfillSnapshot.prevId, readJson(`${metadata}0003_snapshot.json`).id);

  const userColumns = getTableColumns(users);
  for (const [property, name, type, defaultValue] of [
    ["displayName", "display_name", "string", ""],
    ["bio", "bio", "string", ""],
    ["readyToPlay", "ready_to_play", "boolean", false],
  ]) {
    assert.equal(userColumns[property].name, name);
    assert.equal(userColumns[property].dataType, type);
    assert.equal(userColumns[property].notNull, true);
    assert.equal(userColumns[property].default, defaultValue);
  }
  const roomColumns = getTableColumns(matchRooms);
  assert.equal(roomColumns.courtBookingId.notNull, false);
  assert.equal(roomColumns.locationType.name, "location_type");
  assert.equal(roomColumns.locationType.notNull, true);
  assert.equal(roomColumns.locationName.name, "location_name");
  assert.equal(roomColumns.locationAddress.name, "location_address");
  assert.equal(roomColumns.startsAt.name, "starts_at");
  assert.equal(roomColumns.endsAt.name, "ends_at");
  for (const [property, name, defaultValue] of [
    ["teamName", "team_name", ""],
    ["description", "description", ""],
    ["playType", "play_type", "FRIENDLY"],
    ["level", "level", "ANY"],
  ]) {
    assert.equal(roomColumns[property].name, name);
    assert.equal(roomColumns[property].dataType, "string");
    assert.equal(roomColumns[property].notNull, true);
    assert.equal(roomColumns[property].default, defaultValue);
  }
});

test("backfill migration gives existing non-admin users their personal wallet", () => {
  const sql = readFileSync(`${migrations}0004_backfill_user_wallets.sql`, "utf8");
  assert.match(sql, /INSERT INTO "wallets" \("user_id", "wallet_type"\)/);
  assert.match(sql, /SELECT "id", 'PERSONAL' FROM "users"/);
  assert.match(sql, /WHERE "role" <> 'ADMIN'/);
  assert.match(sql, /ON CONFLICT \("user_id"\) DO NOTHING/);
  assert.doesNotMatch(sql, /DROP\s+(TABLE|SCHEMA|COLUMN)|TRUNCATE|DELETE\s+FROM/i);
});
