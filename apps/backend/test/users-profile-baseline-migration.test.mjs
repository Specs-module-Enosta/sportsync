import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { getTableColumns } from "drizzle-orm";
import { users } from "../dist/db/schema/users.js";

const migrations = fileURLToPath(new URL("../src/db/migrations/", import.meta.url));
const metadata = fileURLToPath(new URL("../src/db/migrations/meta/", import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

test("profile baseline migration adds only missing user columns and tracks the snapshot", () => {
  const sql = readFileSync(`${migrations}0007_users_profile_baseline.sql`, "utf8");
  const statements = sql.split("--> statement-breakpoint").map((part) => part.trim());
  assert.deepEqual(statements, [
    `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "display_name" varchar(80) DEFAULT '' NOT NULL;`,
    `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "bio" text DEFAULT '' NOT NULL;`,
    `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "ready_to_play" boolean DEFAULT false NOT NULL;`,
  ]);

  const previous = readJson(`${metadata}0006_snapshot.json`);
  const current = readJson(`${metadata}0007_snapshot.json`);
  const journal = readJson(`${metadata}_journal.json`);
  assert.equal(current.prevId, previous.id);
  assert.equal(current.version, previous.version);
  assert.equal(current.dialect, previous.dialect);
  const baseline = journal.entries.find((entry) => entry.tag === "0007_users_profile_baseline");
  assert.equal(baseline?.idx, 7);
  assert.ok(journal.entries.at(-1).idx > 7);
  assert.ok(!journal.entries.some((entry) => entry.tag === "0004_loose_titania"));

  const previousColumns = previous.tables["public.users"].columns;
  const currentColumns = current.tables["public.users"].columns;
  assert.deepEqual(Object.keys(currentColumns).filter((name) => !(name in previousColumns)), [
    "display_name",
    "bio",
    "ready_to_play",
  ]);
  for (const name of Object.keys(previousColumns)) {
    assert.deepEqual(currentColumns[name], previousColumns[name]);
  }
  const beforeWithoutUsers = structuredClone(previous);
  const afterWithoutUsers = structuredClone(current);
  delete beforeWithoutUsers.id;
  delete beforeWithoutUsers.prevId;
  delete afterWithoutUsers.id;
  delete afterWithoutUsers.prevId;
  beforeWithoutUsers.tables["public.users"].columns = currentColumns;
  assert.deepEqual(afterWithoutUsers, beforeWithoutUsers);

  const schemaColumns = getTableColumns(users);
  for (const [property, name, type, defaultValue] of [
    ["displayName", "display_name", "varchar", ""],
    ["bio", "bio", "text", ""],
    ["readyToPlay", "ready_to_play", "boolean", false],
  ]) {
    assert.equal(schemaColumns[property].name, name);
    assert.equal(schemaColumns[property].dataType, type === "varchar" || type === "text" ? "string" : type);
    assert.equal(schemaColumns[property].notNull, true);
    assert.equal(schemaColumns[property].default, defaultValue);
  }
});
