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

test("baseline migration creates the profile and manual match location columns", () => {
  const files = readdirSync(migrations).filter((name) => name.endsWith(".sql"));
  assert.deepEqual(files, [
    "0000_baseline.sql", "0001_team_details.sql", "0010_common_justin_hammer.sql",
    "0011_uneven_the_order.sql", "0012_pale_tiger_shark.sql", "0013_court_slot_lock.sql",
  ]);
  for (const file of files) {
    assert.doesNotMatch(readFileSync(`${migrations}${file}`, "utf8"),
      /DROP\s+(TABLE|SCHEMA|COLUMN)|TRUNCATE|DELETE\s+FROM/i);
  }
  const sql = readFileSync(`${migrations}0000_baseline.sql`, "utf8");
  for (const column of ["display_name", "bio", "ready_to_play"]) {
    assert.match(sql, new RegExp(`"${column}"`));
  }
  for (const column of [
    "location_type", "sport_id", "location_name", "location_address", "starts_at", "ends_at",
  ]) {
    assert.match(sql, new RegExp(`"${column}"`));
  }
  assert.match(sql, /"court_booking_id" uuid,\n/);

  const teamSql = readFileSync(`${migrations}0001_team_details.sql`, "utf8");
  for (const column of ["team_name", "description", "play_type", "level"]) {
    assert.match(teamSql, new RegExp(`ADD COLUMN "${column}"`));
  }

  const journal = readJson(`${metadata}_journal.json`);
  assert.ok(journal.entries.length >= 2);
  assert.equal(journal.entries[0].tag, "0000_baseline");
  assert.equal(journal.entries[1].tag, "0001_team_details");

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
