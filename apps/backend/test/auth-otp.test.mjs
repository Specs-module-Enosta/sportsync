import assert from "node:assert/strict";
import { test } from "node:test";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import { authOtpChallenges, users } from "../dist/db/schema/index.js";
import { consumeEmailOtp, resetPasswordWithOtp, saveEmailOtpChallenge } from "../dist/modules/auth/auth.repository.js";
import { constantTimeEqual, generateOtp, hashEmailOtp, sendOtpEmail } from "../dist/modules/auth/auth.otp.js";
import { createSessionValue, parseSessionValue, sendPasswordResetOtp } from "../dist/modules/auth/auth.service.js";
import { resetPasswordSchema } from "../dist/modules/auth/auth.schema.js";

function otpTransaction(storedHash) {
  const state = { attempts: 0, consumedAt: null, passwordHash: null, authVersion: 0, status: "RESET_REQUIRED" };
  const tx = {
    update: (table) => ({
      set: (values) => ({
        where: () => ({
          returning: async () => {
            if (table === authOtpChallenges) {
              if ("attempts" in values) {
                if (state.consumedAt || state.attempts >= 5) return [];
                state.attempts += 1;
                return [{ id: "challenge-id", codeHash: storedHash }];
              }
              if (state.consumedAt) return [];
              state.consumedAt = values.consumedAt;
              return [{ id: "challenge-id" }];
            }
            if (table === users) {
              state.passwordHash = values.passwordHash;
              state.authVersion += 1;
              state.status = values.status;
              return [{ id: "user-id" }];
            }
            return [];
          },
        }),
      }),
    }),
    select: () => ({
      from: (table) => ({
        where: () => ({
          limit: async () => table === users ? [{ id: "user-id" }] : [],
        }),
      }),
    }),
  };
  return { db: { transaction: (run) => run(tx) }, tx, state };
}

test("password reset OTP is six digits and its hash is bound to email and purpose", async () => {
  const code = generateOtp();
  assert.match(code, /^\d{6}$/);
  const secret = "s".repeat(32);
  const hash = await hashEmailOtp("player@example.test", "password_reset", code, secret);
  assert.equal(hash, await hashEmailOtp("player@example.test", "password_reset", code, secret));
  assert.notEqual(hash, await hashEmailOtp("other@example.test", "password_reset", code, secret));
  assert.equal(constantTimeEqual(hash, hash), true);
  assert.equal(constantTimeEqual(hash, `${hash.slice(0, -1)}0`), false);
});

test("session values carry a password-reset version and accept pre-migration sessions", () => {
  const now = Date.now();
  const session = parseSessionValue(createSessionValue("user-id", 3, now));
  assert.deepEqual(session, {
    userId: "user-id",
    authVersion: 3,
    expiresAt: now + 7 * 24 * 60 * 60 * 1000,
  });
  assert.equal(parseSessionValue(`user-id.${now + 1000}`).authVersion, 0);
  assert.equal(parseSessionValue(`user-id.3.${now - 1000}`), null);
});

test("OTP verification counts invalid attempts and consumes a correct code once", async () => {
  const codeHash = "c".repeat(64);
  const now = new Date();
  const failed = otpTransaction(codeHash);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal(await consumeEmailOtp(failed.tx, "player@example.test", "password_reset", "d".repeat(64), now), false);
  }
  assert.equal(failed.state.attempts, 5);
  assert.equal(await consumeEmailOtp(failed.tx, "player@example.test", "password_reset", codeHash, now), false);

  const valid = otpTransaction(codeHash);
  assert.equal(await consumeEmailOtp(valid.tx, "player@example.test", "password_reset", codeHash, now), true);
  assert.ok(valid.state.consumedAt instanceof Date);
  assert.equal(await consumeEmailOtp(valid.tx, "player@example.test", "password_reset", codeHash, now), false);
});

test("resetting a password increments auth version in the same OTP transaction", async () => {
  const codeHash = "a".repeat(64);
  const { db, state } = otpTransaction(codeHash);
  const updated = await resetPasswordWithOtp(
    db,
    "player@example.test",
    codeHash,
    async () => "new-password-hash",
    new Date(),
  );
  assert.equal(updated, true);
  assert.equal(state.passwordHash, "new-password-hash");
  assert.equal(state.authVersion, 1);
  assert.equal(state.status, "ACTIVE");
});

test("resending an OTP is rate limited for one minute", async () => {
  const now = new Date();
  const db = {
    transaction: (run) => run({
      execute: async () => undefined,
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [{ lastSentAt: new Date(now.getTime() - 30_000) }],
          }),
        }),
      }),
      insert: () => {
        throw new Error("A throttled request must not replace the challenge.");
      },
    }),
  };
  await assert.rejects(
    saveEmailOtpChallenge(
      db,
      "player@example.test",
      "password_reset",
      "a".repeat(64),
      now,
      new Date(now.getTime() + 10 * 60_000),
      async () => { throw new Error("A throttled request must not send email."); },
    ),
    { status: 429 },
  );
});

test("email delivery failures roll back an OTP replacement", async () => {
  const previous = { codeHash: "old-hash", lastSentAt: new Date(Date.now() - 61_000) };
  let challenge = previous;
  const db = {
    transaction: async (run) => {
      const before = challenge;
      try {
        await run({
          execute: async () => undefined,
          select: () => ({ from: () => ({ where: () => ({ limit: async () => [challenge] }) }) }),
          insert: () => ({
            values: (values) => ({
              onConflictDoUpdate: async () => { challenge = values; },
            }),
          }),
        });
      } catch (error) {
        challenge = before;
        throw error;
      }
    },
  };
  await assert.rejects(
    saveEmailOtpChallenge(db, "player@example.test", "password_reset", "new-hash",
      new Date(), new Date(Date.now() + 600_000), async () => { throw new Error("mail failed"); }),
    /mail failed/,
  );
  assert.equal(challenge, previous);
});

test("requesting a reset returns the same public result during cooldown and provider failures", async () => {
  let challenge;
  let sent = 0;
  const db = {
    select: () => ({
      from: () => ({ where: async () => [{ status: "ACTIVE" }] }),
    }),
    transaction: async (run) => {
      const before = challenge;
      try {
        return await run({
          execute: async () => undefined,
          select: () => ({
            from: () => ({ where: () => ({ limit: async () => challenge ? [challenge] : [] }) }),
          }),
          insert: () => ({
            values: (values) => ({ onConflictDoUpdate: async () => { challenge = values; } }),
          }),
        });
      } catch (error) {
        challenge = before;
        throw error;
      }
    },
  };
  const env = { RESEND_API_KEY: "test-key", EMAIL_FROM: "SportSync <no-reply@example.test>" };
  const secret = "s".repeat(32);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { sent += 1; return new Response(null, { status: 200 }); };
  try {
    assert.equal(await sendPasswordResetOtp(db, "player@example.test", secret, env), undefined);
    assert.equal(await sendPasswordResetOtp(db, "player@example.test", secret, env), undefined);
    assert.equal(sent, 1);
    challenge.lastSentAt = new Date(Date.now() - 61_000);
    const previous = challenge;
    globalThis.fetch = async () => { sent += 1; return new Response("provider detail", { status: 500 }); };
    const originalConsoleError = console.error;
    let logged = "";
    console.error = (message) => { logged = message; };
    try {
      assert.equal(await sendPasswordResetOtp(db, "player@example.test", secret, env), undefined);
    } finally {
      console.error = originalConsoleError;
    }
    assert.equal(challenge, previous);
    assert.equal(sent, 2);
    assert.equal(logged, "Password reset email delivery failed");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("requesting a reset for an unknown account does not send an email", async () => {
  let emailSent = false;
  const db = {
    select: () => ({
      from: () => ({
        where: async () => [],
      }),
    }),
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    emailSent = true;
    return new Response(null, { status: 200 });
  };
  try {
    await sendPasswordResetOtp(db, "unknown@example.test", "s".repeat(32), {
      RESEND_API_KEY: "test-key",
      EMAIL_FROM: "SportSync <no-reply@example.test>",
    });
    assert.equal(emailSent, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("legacy reset-required accounts can receive a code but inactive accounts cannot", async () => {
  let status = "RESET_REQUIRED";
  const db = {
    select: () => ({ from: () => ({ where: async () => [{ status }] }) }),
    transaction: (run) => run({
      execute: async () => undefined,
      select: () => ({ from: () => ({ where: () => ({ limit: async () => [] }) }) }),
      insert: () => ({
        values: () => ({ onConflictDoUpdate: async () => undefined }),
      }),
    }),
  };
  const originalFetch = globalThis.fetch;
  let sent = 0;
  globalThis.fetch = async () => { sent += 1; return new Response(null, { status: 200 }); };
  try {
    const env = { RESEND_API_KEY: "test-key", EMAIL_FROM: "SportSync <no-reply@example.test>" };
    await sendPasswordResetOtp(db, "player@example.test", "s".repeat(32), env);
    assert.equal(sent, 1);
    status = "SUSPENDED";
    await sendPasswordResetOtp(db, "player@example.test", "s".repeat(32), env);
    assert.equal(sent, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("email delivery reports missing configuration and hides provider details", async () => {
  await assert.rejects(sendOtpEmail({}, "player@example.test", "123456"), { status: 503 });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("private provider detail", { status: 500 });
  try {
    await assert.rejects(
      sendOtpEmail({
        RESEND_API_KEY: "test-key",
        EMAIL_FROM: "SportSync <no-reply@example.test>",
      }, "player@example.test", "123456"),
      (error) => error.status === 502 && !error.message.includes("private provider detail"),
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("email delivery uses the configured sender and keeps provider failures generic", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return new Response(null, { status: 200 });
  };
  try {
    await sendOtpEmail({
      RESEND_API_KEY: "test-key",
      EMAIL_FROM: "SportSync <no-reply@example.test>",
    }, "player@example.test", "012345");
    assert.equal(requestUrl, "https://api.resend.com/emails");
    assert.equal(requestOptions.headers.Authorization, "Bearer test-key");
    const body = JSON.parse(requestOptions.body);
    assert.equal(body.from, "SportSync <no-reply@example.test>");
    assert.deepEqual(body.to, ["player@example.test"]);
    assert.match(body.text, /012345/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("reset schema enforces a six-digit code and an eight-character password", () => {
  const input = {
    email: " Player@Example.Test ",
    code: "012345",
    newPassword: "new-password-123",
  };
  assert.equal(resetPasswordSchema.parse(input).email, "player@example.test");
  assert.equal(resetPasswordSchema.safeParse({ ...input, code: "12345" }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ ...input, newPassword: "short" }).success, false);
});

test("password reset endpoints validate malformed input before database access", async () => {
  const requests = [
    ["/users/forgotPassword", { email: "invalid" }],
    ["/users/resetPassword", { email: "invalid", code: "123", newPassword: "short" }],
  ];
  for (const handler of [app, worker]) {
    for (const [path, body] of requests) {
      const response = await handler.fetch(new Request(`https://sportsync.test${path}`, {
        method: "POST",
        headers: { Origin: "https://sportsync.test", "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }), { AUTH_SECRET: "a".repeat(32) });
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { error: "Validation failed" });
    }
  }
});

test("password reset endpoints reject untrusted origins in Node and Worker", async () => {
  for (const handler of [app, worker]) {
    for (const [path, body] of [
      ["/users/forgotPassword", { email: "player@example.test" }],
      ["/users/resetPassword", { email: "player@example.test", code: "123456", newPassword: "password123" }],
    ]) {
      const response = await handler.fetch(new Request(`https://sportsync.test${path}`, {
        method: "POST",
        headers: { Origin: "https://untrusted.test", "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }), { AUTH_SECRET: "a".repeat(32) });
      assert.equal(response.status, 403);
    }
  }
});
