import assert from "node:assert/strict";
import { test } from "node:test";
import { createAdaptorServer } from "@hono/node-server";
import { Hono } from "hono";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import { createProfileControllers } from "../dist/modules/system/users/users.controller.js";
import { requireTrustedOrigin } from "../dist/middlewares/trusted-origin.js";
import { errorHandler } from "../dist/middlewares/error-handler.js";

const secret = "a".repeat(32);
const initial = { displayName: "", bio: "", readyToPlay: false };

function mockDatabase() {
  let profile = { ...initial };
  let updateValues;
  let reads = 0;
  const db = {
    select: () => ({
      from: () => ({
        where: async () => {
          reads++;
          return [{ ...profile }];
        },
      }),
    }),
    update: () => ({
      set: (values) => {
        updateValues = values;
        return { where: () => ({ returning: async () => {
          profile = { ...profile, displayName: values.displayName, bio: values.bio,
            readyToPlay: values.readyToPlay };
          return [{ ...profile }];
        } }) };
      },
    }),
  };
  return { db, get updateValues() { return updateValues; }, get reads() { return reads; } };
}

// Production controller and service/repository with only auth and database access replaced.
function profileTestApp(database) {
  const harness = new Hono();
  const handlers = createProfileControllers(async (_url, run) => run(database.db));
  const authenticate = async (c, next) => {
    c.set("authUser", { id: "player-id", email: "private@example.test",
      role: c.req.header("X-Test-Role") ?? "PLAYER" });
    await next();
  };
  harness.get("/users/me/profile", authenticate, handlers.getOwnProfile);
  harness.patch("/users/me/profile", authenticate, requireTrustedOrigin, handlers.updateOwnProfile);
  harness.onError(errorHandler);
  return harness;
}

async function nodeRequest(harness, path, init = {}) {
  const server = createAdaptorServer({ fetch: (request) => harness.fetch(request, {}) });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}${path}`;
    return await fetch(url, {
      ...init,
      headers: { ...init.headers, ...(init.method === "PATCH" ? { Origin: new URL(url).origin } : {}) },
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("profile defaults, update and readback use an explicit safe projection on Node and Worker", async () => {
  for (const runtime of ["Node", "Worker"]) {
    const database = mockDatabase();
    const harness = profileTestApp(database);
    const request = (method, body, headers = {}) => runtime === "Node"
      ? nodeRequest(harness, "/users/me/profile", {
          method, headers, ...(body === undefined ? {} : { body }),
        })
      : harness.fetch(new Request("https://sportsync.test/users/me/profile", {
          method, headers: { ...headers, ...(method === "PATCH" ? { Origin: "https://sportsync.test" } : {}) },
          ...(body === undefined ? {} : { body }),
        }), {});
    assert.deepEqual(await (await request("GET")).json(), { profile: initial });
    const updated = { displayName: "  Alex  ", bio: "Available on weekends", readyToPlay: true };
    const response = await request("PATCH", JSON.stringify(updated), { "Content-Type": "application/json" });
    assert.equal(response.status, 200);
    const expected = { displayName: "Alex", bio: updated.bio, readyToPlay: true };
    assert.deepEqual(await response.json(), { profile: expected });
    assert.deepEqual(await (await request("GET")).json(), { profile: expected });
    assert.deepEqual(Object.keys(database.updateValues).sort(),
      ["bio", "displayName", "readyToPlay", "updatedAt"].sort());
    assert.equal(database.reads, 2);
  }
});

test("profile rejects malformed or unsafe input and does not write on Node and Worker", async () => {
  for (const runtime of ["Node", "Worker"]) {
    const database = mockDatabase();
    const harness = profileTestApp(database);
    for (const body of [
      "{", "null", JSON.stringify({ displayName: " ", bio: "", readyToPlay: false }),
      JSON.stringify({ displayName: "x".repeat(81), bio: "", readyToPlay: false }),
      JSON.stringify({ displayName: "x", bio: "x".repeat(501), readyToPlay: false }),
      JSON.stringify({ displayName: "x", bio: "", readyToPlay: "true" }),
      JSON.stringify({ displayName: "x", bio: "" }),
      JSON.stringify({ displayName: "x", bio: "", readyToPlay: false, role: "ADMIN" }),
      JSON.stringify({ displayName: "x", bio: "", readyToPlay: false, skillLevel: 10 }),
    ]) {
      const response = runtime === "Node"
        ? await nodeRequest(harness, "/users/me/profile", { method: "PATCH", body })
        : await harness.fetch(new Request("https://sportsync.test/users/me/profile", {
          method: "PATCH", headers: { Origin: "https://sportsync.test" }, body,
        }), {});
      assert.equal(response.status, 400, `${runtime}: ${body.slice(0, 30)}`);
      assert.deepEqual(await response.json(), { error: "Validation failed" });
    }
    assert.equal(database.updateValues, undefined);
    const forbidden = runtime === "Node"
      ? await nodeRequest(harness, "/users/me/profile", { headers: { "X-Test-Role": "ADMIN" } })
      : await harness.fetch(new Request("https://sportsync.test/users/me/profile",
        { headers: { "X-Test-Role": "VENUE_OWNER" } }), {});
    assert.equal(forbidden.status, 403);
    assert.deepEqual(await forbidden.json(), { error: "Forbidden" });
    assert.equal(database.reads, 0);
  }
});

test("profile requests enforce auth, configuration, and trusted origin on the real shared app", async () => {
  for (const method of ["GET", "PATCH"]) {
    const init = { method, ...(method === "PATCH" ? { body: "{}" } : {}) };
    const nodeUnauthorized = await nodeRequest(app, "/users/me/profile", init);
    assert.equal(nodeUnauthorized.status, 503);
    assert.deepEqual(await nodeUnauthorized.json(), { error: "Authentication is not configured" });
    const unauthorized = await worker.fetch(
      new Request("https://sportsync.test/users/me/profile", init), { AUTH_SECRET: secret });
    assert.equal(unauthorized.status, 401);
    assert.deepEqual(await unauthorized.json(), { error: "Authentication required" });
    const unavailable = await worker.fetch(
      new Request("https://sportsync.test/users/me/profile", init), {});
    assert.equal(unavailable.status, 503);
    assert.deepEqual(await unavailable.json(), { error: "Authentication is not configured" });
  }
  const untrusted = await profileTestApp(mockDatabase()).fetch(
    new Request("https://sportsync.test/users/me/profile", {
      method: "PATCH", headers: { Origin: "https://evil.test" }, body: "{}",
    }), {});
  assert.equal(untrusted.status, 403);
  assert.deepEqual(await untrusted.json(), { error: "Origin not allowed" });
});
