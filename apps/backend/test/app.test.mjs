import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { createAdaptorServer } from "@hono/node-server"
import { app } from "../dist/app.js";
import { users } from "../dist/db/schema/system/users.js";
import worker from "../dist/worker.js";
import { signUpSchema } from "../dist/modules/system/auth/auth.schema.js";
import { createAccount } from "../dist/modules/system/auth/auth.repository.js";

let server;
let baseUrl;

before(async () => {
  server = createAdaptorServer({ fetch: (request) => app.fetch(request, {}) });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

test("GET /health returns an OK health response", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: "ok",
    service: "sportsync-backend",
  });
});

test("unknown routes return a JSON 404", async () => {
  const response = await fetch(`${baseUrl}/missing`);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Not found" });
});

test("Cloudflare Worker handler serves the health endpoint", async () => {
  const response = await worker.fetch(
    new Request("https://sportsync.test/health"),
    {},
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: "ok",
    service: "sportsync-backend",
  });
});

test("Cloudflare Worker handler returns 404 for unknown routes", async () => {
  const response = await worker.fetch(
    new Request("https://sportsync.test/missing"),
    {},
  );
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Not found" });
});

test("Cloudflare Worker handler allows the configured Vercel origin", async () => {
  const response = await worker.fetch(
    new Request("https://sportsync.test/health", {
      headers: { Origin: "https://sportsync.vercel.app" },
    }),
    { CORS_ALLOWED_ORIGIN: "https://sportsync.vercel.app" },
  );
  assert.equal(response.headers.get("access-control-allow-origin"), "https://sportsync.vercel.app");
});

test("Cloudflare Worker handler responds to an allowed CORS preflight", async () => {
  const response = await worker.fetch(
    new Request("https://sportsync.test/health", {
      method: "OPTIONS",
      headers: { Origin: "https://sportsync.vercel.app" },
    }),
    { CORS_ALLOWED_ORIGIN: "https://sportsync.vercel.app" },
  );
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-methods"), "GET, POST, PUT, PATCH, DELETE, OPTIONS");
});

test("Cloudflare Worker handler rejects a disallowed CORS preflight", async () => {
  const response = await worker.fetch(
    new Request("https://sportsync.test/health", {
      method: "OPTIONS",
      headers: { Origin: "https://untrusted.example" },
    }),
    { CORS_ALLOWED_ORIGIN: "https://sportsync.vercel.app" },
  );
  assert.equal(response.status, 403);
  assert.equal(response.headers.get("access-control-allow-origin"), null);
});

test("database readiness reports missing configuration without exposing secrets", async () => {
  const response = await worker.fetch(
    new Request("https://sportsync.test/health/ready"),
    {},
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    status: "unavailable",
    database: "not_configured",
  });
});

test("POST /users is no longer exposed", async () => {
  const response = await fetch(`${baseUrl}/users`, { method: "POST", body: "{}" });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Not found" });
});

test("GET /users/:id requires an authenticated session", async () => {
  const response = await worker.fetch(
    new Request("https://sportsync.test/users/123"),
    { AUTH_SECRET: "a".repeat(32) },
  );
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Authentication required" });
});

test("GET /users/:id reports missing auth configuration", async () => {
  const response = await worker.fetch(
    new Request("https://sportsync.test/users/00000000-0000-0000-0000-000000000000"),
    {},
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "Authentication is not configured" });
});

test("GET /users/me requires a signed session in Node and Worker", async () => {
  const node = await fetch(`${baseUrl}/users/me`);
  const edge = await worker.fetch(new Request("https://sportsync.test/users/me"), {
    AUTH_SECRET: "a".repeat(32),
  });
  assert.equal(node.status, 503);
  assert.equal(edge.status, 401);
  assert.deepEqual(await edge.json(), { error: "Authentication required" });
});

test("Node server and Worker validate the OTP request contract", async () => {
  const body = JSON.stringify({ email: "invalid" });
  const node = await fetch(`${baseUrl}/users/sendSignUpOtp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: baseUrl },
    body,
  });
  const edge = await worker.fetch(new Request("https://sportsync.test/users/sendSignUpOtp", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://sportsync.test" },
    body,
  }), { AUTH_SECRET: "a".repeat(32) });
  assert.equal(node.status, 400);
  assert.equal(edge.status, 400);
});

test("notification history and FCM token registration require the signed session", async () => {
  const history = await worker.fetch(new Request("https://sportsync.test/notifications"), {
    AUTH_SECRET: "a".repeat(32),
  });
  const token = await worker.fetch(new Request("https://sportsync.test/notifications/tokens", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://sportsync.test" },
    body: JSON.stringify({ token: "test-registration-token-that-is-long-enough" }),
  }), { AUTH_SECRET: "a".repeat(32) });
  assert.equal(history.status, 401);
  assert.equal(token.status, 401);
});

test("sign-in validates malformed input before requiring the database", async () => {
  const response = await worker.fetch(
    new Request("https://sportsync.test/users/signIn", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://sportsync.test" },
      body: JSON.stringify({ email: "not-an-email", password: "" }),
    }),
    { AUTH_SECRET: "a".repeat(32) },
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Validation failed" });
});

test("signup permits only player and venue owner roles and requires verified email data", () => {
  const input = {
    email: " Owner@Example.com ", username: "owner", phone: "0905123456",
    password: "password-123", verificationCode: "123456",
  };
  assert.equal(signUpSchema.parse({ ...input, role: "VENUE_OWNER" }).role, "VENUE_OWNER");
  assert.equal(signUpSchema.parse({ ...input, role: "PLAYER" }).role, "PLAYER");
  assert.equal(signUpSchema.parse(input).role, "PLAYER");
  assert.equal(signUpSchema.parse(input).email, "owner@example.com");
  assert.equal(signUpSchema.safeParse({ ...input, verificationCode: "bad" }).success, false);
  for (const role of ["ADMIN", "admin", "", null, 1]) {
    assert.equal(signUpSchema.safeParse({ ...input, role }).success, false);
  }
});

function fakeSignupDb() {
  const writes = [];
  const tx = {
    insert: () => ({
      values: (data) => {
        writes.push({ data });
        return { onConflictDoNothing: () => ({ returning: async () => [data] }) };
      },
    }),
  };
  return { db: { transaction: async (run) => run(tx) }, writes };
}

test("signup persists the validated venue owner role and an active account", async () => {
  const { db, writes } = fakeSignupDb();
  const user = await createAccount(db, {
    email: "owner@example.com", password: "password-123",
    passwordHash: "hashed", role: "VENUE_OWNER",
  });
  const userValues = writes[0].data;
  assert.equal(userValues.role, "VENUE_OWNER");
  assert.equal(userValues.status, "ACTIVE");
  assert.equal(user.role, "VENUE_OWNER");
});

test("signup creates the personal wallet in the same transaction as the account", async () => {
  const { db, writes } = fakeSignupDb();
  const user = await createAccount(db, {
    email: "player@example.com", password: "password-123",
    passwordHash: "hashed", role: "PLAYER",
  });
  assert.equal(writes.length, 3);
  assert.equal(writes[1].data.userId, user.id);
  assert.equal(writes[1].data.walletType, "PERSONAL");
  assert.equal(writes[1].data.balance, undefined);
});

test("signup does not create a wallet when the email already exists", async () => {
  const writes = [];
  const tx = {
    insert: () => ({
      values: (data) => {
        writes.push(data);
        return { onConflictDoNothing: () => ({ returning: async () => [] }) };
      },
    }),
  };
  const user = await createAccount({ transaction: async (run) => run(tx) }, {
    email: "taken@example.com", password: "password-123",
    passwordHash: "hashed", role: "PLAYER",
  });
  assert.equal(user, undefined);
  assert.equal(writes.length, 1);
});

test("signup rejects administrator registration on Node and Worker before database access", async () => {
  const input = JSON.stringify({ email: "owner@example.com", password: "password-123", role: "ADMIN" });
  const node = await fetch(`${baseUrl}/users/signUp`, {
    method: "POST", headers: { "Content-Type": "application/json", Origin: baseUrl }, body: input,
  });
  const edge = await worker.fetch(new Request("https://sportsync.test/users/signUp", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: "https://sportsync.test" }, body: input,
  }), { AUTH_SECRET: "a".repeat(32) });
  for (const response of [node, edge]) {
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "Validation failed" });
  }
});

test("Worker environments configure PayOS API and Vercel redirect URLs", () => {
  const config = JSON.parse(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
  const origins = {
    staging: "https://sportsync-frontend-staging.vercel.app",
    production: "https://sportsync-frontend.vercel.app",
  };
  for (const [environment, origin] of Object.entries(origins)) {
    const vars = config.env[environment].vars;
    const returnUrl = `${origin}/nguoi-choi/giao-dich-cua-toi`;
    assert.equal(vars.PAYOS_API_URL, "https://api-merchant.payos.vn");
    assert.equal(vars.PAYOS_RETURN_URL, returnUrl);
    assert.equal(vars.PAYOS_CANCEL_URL, returnUrl);
  }
});
