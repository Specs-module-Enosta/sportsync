import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import worker from "../dist/worker.js";
import { isActiveChatMember, isChatReadOnly } from "../dist/modules/player/chat/chat.policy.js";
import { chatMessagesQuerySchema, chatSendMessageSchema } from "../dist/modules/player/chat/chat.schema.js";
import * as service from "../dist/modules/player/chat/chat.service.js";

const uuid = "11111111-1111-4111-8111-111111111111";
const messageId = "22222222-2222-4222-8222-222222222222";
const secret = "s".repeat(32);
const player = { id: uuid, role: "PLAYER" };

test("chat schemas validate strict payloads", () => {
  assert.equal(chatSendMessageSchema.safeParse({ body: "  Xin chào  " }).data.body, "Xin chào");
  assert.equal(chatSendMessageSchema.safeParse({ body: "a" }).success, true);
  assert.equal(chatSendMessageSchema.safeParse({ body: "a".repeat(1000) }).success, true);
  assert.equal(chatSendMessageSchema.safeParse({ body: "a".repeat(1001) }).success, false);
  assert.equal(chatSendMessageSchema.safeParse({ body: "   " }).success, false);
  assert.equal(chatSendMessageSchema.safeParse({ body: "" }).success, false);
  assert.equal(chatSendMessageSchema.safeParse({ body: "hi", extra: true }).success, false);

  assert.equal(chatMessagesQuerySchema.parse({}).limit, 50);
  assert.equal(chatMessagesQuerySchema.safeParse({ after: "2026-12-29T10:00:00.000Z", afterId: uuid }).success, true);
  assert.equal(chatMessagesQuerySchema.safeParse({ after: "2026-12-29T10:00:00.000Z" }).success, false);
  assert.equal(chatMessagesQuerySchema.safeParse({ after: "not-a-date", afterId: uuid }).success, false);
  assert.equal(chatMessagesQuerySchema.safeParse({ afterId: "not-a-uuid" }).success, false);
  assert.equal(chatMessagesQuerySchema.safeParse({ limit: 0 }).success, false);
  assert.equal(chatMessagesQuerySchema.safeParse({ limit: 101 }).success, false);
  assert.equal(chatMessagesQuerySchema.safeParse({ limit: 50, extra: "x" }).success, false);
});

test("chat membership policy accepts only the host, PAID players and unexpired HOLD players", () => {
  const now = new Date("2026-12-29T10:00:00.000Z");
  assert.equal(isActiveChatMember({ status: "PAID", holdExpiresAt: null }, now), true);
  assert.equal(isActiveChatMember({ status: "HOLD", holdExpiresAt: null }, now), true);
  assert.equal(isActiveChatMember({ status: "HOLD", holdExpiresAt: new Date(now.getTime() + 60_000) }, now), true);
  assert.equal(isActiveChatMember({ status: "HOLD", holdExpiresAt: new Date(now.getTime() - 60_000) }, now), false);
  assert.equal(isActiveChatMember({ status: "WAITLISTED", holdExpiresAt: null }, now), false);
  assert.equal(isActiveChatMember({ status: "WITHDRAWN", holdExpiresAt: null }, now), false);
  assert.equal(isActiveChatMember({ status: "REMOVED", holdExpiresAt: null }, now), false);
  assert.equal(isActiveChatMember({ status: "EXPIRED", holdExpiresAt: null }, now), false);
  assert.equal(isActiveChatMember(null, now), false);
  assert.equal(isActiveChatMember(undefined, now), false);

  assert.equal(isChatReadOnly("CANCELLED"), true);
  assert.equal(isChatReadOnly("EXPIRED"), true);
  assert.equal(isChatReadOnly("OPEN"), false);
  assert.equal(isChatReadOnly("DRAFT"), false);
  assert.equal(isChatReadOnly("CONFIRMED"), false);
  assert.equal(isChatReadOnly("COMPLETED"), false);
});

test("chat operations are limited to PLAYER accounts before touching the database", async () => {
  const fakeDb = new Proxy({}, { get() { throw new Error("Database must not be touched"); } });
  for (const role of ["ADMIN", "VENUE_OWNER", "GUEST"]) {
    const actor = { id: uuid, role };
    await assert.rejects(() => service.listMessages(fakeDb, actor, uuid, { limit: 50 }), (error) => error.status === 403);
    await assert.rejects(() => service.sendMessage(fakeDb, actor, uuid, { body: "hi" }), (error) => error.status === 403);
    await assert.rejects(() => service.markChatRead(fakeDb, actor, uuid), (error) => error.status === 403);
    await assert.rejects(() => service.deleteMessage(fakeDb, actor, uuid, messageId), (error) => error.status === 403);
  }
  await assert.rejects(() => service.listMessages(fakeDb, player, uuid, { limit: 50 }), (error) => {
    assert.ok(error instanceof Error);
    return true;
  });
});

test("chat routes require authentication on the real shared app", async () => {
  for (const [method, path] of [
    ["GET", `/players/teams/${uuid}/messages`],
    ["POST", `/players/teams/${uuid}/messages`],
    ["POST", `/players/teams/${uuid}/chat/read`],
    ["DELETE", `/players/teams/${uuid}/messages/${messageId}`],
  ]) {
    const init = { method, ...(["POST", "DELETE"].includes(method) ? { body: "{}", headers: { "Content-Type": "application/json" } } : {}) };
    const unauthorized = await worker.fetch(
      new Request(`https://sportsync.test${path}`, init), { AUTH_SECRET: secret });
    assert.equal(unauthorized.status, 401, `${method} ${path}`);
    const notConfigured = await worker.fetch(new Request(`https://sportsync.test${path}`, init), {});
    assert.equal(notConfigured.status, 503, `${method} ${path}`);
  }
});

test("team chat migration is additive and creates only chat tables", async () => {
  const sql = await readFile(new URL("../src/db/migrations/player/0008_team_chat.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE "team_messages"/);
  assert.match(sql, /CREATE TABLE "team_chat_reads"/);
  assert.match(sql, /CREATE UNIQUE INDEX "team_chat_reads_room_user_unique"/);
  assert.match(sql, /CREATE INDEX "team_messages_room_created_idx"/);
  assert.doesNotMatch(sql, /\bDROP\b/i);
  assert.doesNotMatch(sql, /ALTER TYPE/i);
  assert.doesNotMatch(sql, /ALTER TABLE "(users|match_rooms|match_participants|notifications)"/i);
});
