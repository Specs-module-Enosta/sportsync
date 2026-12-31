import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { getTableColumns } from "drizzle-orm";
import { matchRooms } from "../dist/db/schema/player/matches.js";
import { users } from "../dist/db/schema/system/users.js";

const migrations = fileURLToPath(new URL("../src/db/migrations/", import.meta.url));
const metadata = fileURLToPath(new URL("../src/db/migrations/meta/", import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

test("baseline migration creates the full schema including profile and match location columns", () => {
  const journal = readJson(`${metadata}_journal.json`);
  const files = readdirSync(migrations, { recursive: true })
    .map((name) => String(name).replace(/\\/g, "/"))
    .filter((name) => name.endsWith(".sql")).sort();
  assert.deepEqual(files, journal.entries.map((entry) => `${entry.tag}.sql`).sort());
  for (const file of files) {
    assert.doesNotMatch(readFileSync(`${migrations}${file}`, "utf8"),
      /DROP\s+(TABLE|SCHEMA|COLUMN)|TRUNCATE|DELETE\s+FROM/i);
  }
  const sql = readFileSync(`${migrations}0000_baseline.sql`, "utf8");
  assert.doesNotMatch(sql,
    /DROP\s+(TABLE|SCHEMA|COLUMN)|TRUNCATE|DELETE\s+FROM/i);
  const walletSql = readFileSync(`${migrations}player/0001_wallet_payment.sql`, "utf8");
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

  const formatSql = readFileSync(`${migrations}venue/0002_venue_coordinates_and_match_formats.sql`, "utf8");
  assert.match(formatSql, /ALTER TABLE "courts" ADD COLUMN "match_formats"/);
  assert.match(formatSql, /ALTER TABLE "venues" ADD COLUMN "latitude" double precision/);
  assert.match(formatSql, /ALTER TABLE "venues" ADD COLUMN "longitude" double precision/);
  const completionSql = readFileSync(`${migrations}system/0004_account_venue_completion.sql`, "utf8");
  assert.match(completionSql, /ALTER COLUMN "email" DROP NOT NULL/);
  assert.match(completionSql, /ADD COLUMN IF NOT EXISTS "username"/);
  assert.match(completionSql, /ADD COLUMN IF NOT EXISTS "auth_version" integer DEFAULT 0 NOT NULL/);
  assert.match(completionSql, /ADD COLUMN IF NOT EXISTS "open_time" varchar\(5\) DEFAULT '00:00' NOT NULL/);
  assert.match(completionSql, /ADD COLUMN IF NOT EXISTS "close_time" varchar\(5\) DEFAULT '24:00' NOT NULL/);
  assert.match(completionSql, /IF NOT EXISTS \([\s\S]*users_username_unique/);
  assert.equal(journal.entries.length, 15);
  assert.deepEqual(journal.entries.map((entry) => entry.idx), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15]);
  assert.equal(journal.entries[0].tag, "0000_baseline");
  assert.equal(journal.entries[1].tag, "player/0001_wallet_payment");
  assert.equal(journal.entries[2].tag, "venue/0002_venue_coordinates_and_match_formats");
  assert.equal(journal.entries[3].tag, "system/0003_notification_center");
  assert.equal(journal.entries[4].tag, "system/0004_account_venue_completion");
  assert.equal(journal.entries[5].tag, "venue/0005_venue_images_and_match_room");
  assert.equal(journal.entries[6].tag, "venue/0006_restore_match_room_team_columns");
  assert.equal(journal.entries[7].tag, "player/0007_restore_match_room_columns");
  assert.equal(journal.entries[8].tag, "player/0008_team_chat");
  assert.equal(journal.entries[9].tag, "player/0009_backfill_user_wallets");
  assert.equal(journal.entries[10].tag, "player/0010_restore_legacy_match_wallet_columns");
  assert.equal(journal.entries[11].tag, "player/0011_allow_legacy_manual_match");
  assert.equal(journal.entries[12].tag, "system/0012_sos_posting_fee");
  assert.equal(journal.entries[13].tag, "0013_auth_email_otp");
  assert.equal(journal.entries[14].tag, "0015_slim_slyde");
  const otpSql = readFileSync(`${migrations}0013_auth_email_otp.sql`, "utf8");
  assert.match(otpSql, /CREATE TABLE "auth_otp_challenges"/);
  assert.match(otpSql, /"code_hash" varchar\(64\) NOT NULL/);
  assert.doesNotMatch(otpSql, /ALTER TABLE/);
  const reconciliationSql = readFileSync(`${migrations}0015_slim_slyde.sql`, "utf8");
  assert.match(reconciliationSql, /CREATE TABLE IF NOT EXISTS "auth_otp_challenges"/);
  assert.match(reconciliationSql, /ADD COLUMN IF NOT EXISTS "auth_version"/);
  assert.match(reconciliationSql, /CREATE UNIQUE INDEX IF NOT EXISTS "auth_otp_challenges_email_purpose_unique"/);
  const sosFeeSql = readFileSync(`${migrations}system/0012_sos_posting_fee.sql`, "utf8");
  assert.match(sosFeeSql, /ADD COLUMN IF NOT EXISTS "sos_posting_fee" integer DEFAULT 10000 NOT NULL/);
  const chatSql = readFileSync(`${migrations}player/0008_team_chat.sql`, "utf8");
  assert.match(chatSql, /CREATE TABLE "team_messages"/);
  assert.match(chatSql, /CREATE TABLE "team_chat_reads"/);
  const teamColumnsSql = readFileSync(`${migrations}venue/0006_restore_match_room_team_columns.sql`, "utf8");
  for (const column of ["team_name", "description", "play_type", "level"]) {
    assert.match(teamColumnsSql, new RegExp(`ADD COLUMN IF NOT EXISTS "${column}"`));
  }
  const roomColumnsSql = readFileSync(`${migrations}player/0007_restore_match_room_columns.sql`, "utf8");
  for (const column of [
    "host_user_id", "court_booking_id", "location_type", "sport_id", "location_name", "location_address",
    "starts_at", "ends_at", "min_players", "max_players", "min_level", "max_level", "cutoff_at",
    "deposit_amount", "court_price", "status",
  ]) {
    assert.match(roomColumnsSql, new RegExp(`ADD COLUMN IF NOT EXISTS "${column}"`));
  }
  for (const column of ["match_room_id", "user_id", "status", "hold_expires_at"]) {
    assert.match(roomColumnsSql, new RegExp(`ADD COLUMN IF NOT EXISTS "${column}"`));
  }
  const snapshots = readdirSync(metadata).filter((name) => name.endsWith("_snapshot.json")).sort();
  assert.deepEqual(snapshots, ["0000_snapshot.json", "0001_snapshot.json", "0002_snapshot.json", "0003_snapshot.json", "0004_snapshot.json", "0005_snapshot.json", "0006_snapshot.json", "0013_snapshot.json", "0015_snapshot.json"]);
  const firstOtpSnapshot = readJson(`${metadata}0013_snapshot.json`);
  const reconciledSnapshot = readJson(`${metadata}0015_snapshot.json`);
  assert.equal(reconciledSnapshot.prevId, firstOtpSnapshot.id);
  assert.deepEqual(reconciledSnapshot.tables, firstOtpSnapshot.tables);
  const mergedSql = readFileSync(`${migrations}venue/0005_venue_images_and_match_room.sql`, "utf8");
  assert.match(mergedSql, /ADD COLUMN IF NOT EXISTS "image_url" text/);
  assert.match(mergedSql, /ADD COLUMN IF NOT EXISTS "image_public_id" text/);
  assert.match(mergedSql, /ADD COLUMN IF NOT EXISTS "match_room_id" uuid/);
  assert.match(mergedSql, /CREATE INDEX IF NOT EXISTS "court_bookings_match_room_idx"/);

  const userColumns = getTableColumns(users);
  assert.equal(userColumns.email.notNull, false);
  assert.equal(userColumns.username.isUnique, true);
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
  const sql = readFileSync(`${migrations}player/0009_backfill_user_wallets.sql`, "utf8");
  assert.match(sql, /INSERT INTO "wallets" \("user_id", "wallet_type"\)/);
  assert.match(sql, /SELECT "id", 'PERSONAL' FROM "users"/);
  assert.match(sql, /WHERE "role" <> 'ADMIN'/);
  assert.match(sql, /ON CONFLICT \("user_id"\) DO NOTHING/);
  assert.doesNotMatch(sql, /DROP\s+(TABLE|SCHEMA|COLUMN)|TRUNCATE|DELETE\s+FROM/i);
});
