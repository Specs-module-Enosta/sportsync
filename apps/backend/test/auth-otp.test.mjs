import assert from "node:assert/strict";
import { test } from "node:test";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import { constantTimeEqual, generateOtp, hashEmailOtp, sendOtpEmail } from "../dist/modules/system/auth/auth.otp.js";
import { authOtpChallenges, users } from "../dist/db/schema/index.js";
import { consumeEmailOtp, resetPasswordWithOtp, saveEmailOtpChallenge } from "../dist/modules/system/auth/auth.repository.js";
import { sendEmailOtp } from "../dist/modules/system/auth/auth.service.js";

function otpTransaction(storedHash) {
  const state = { attempts: 0, consumedAt: null };
  const tx = {
    update: (table) => ({
      set: (values) => ({
        where: () => ({
          returning: async () => {
            if (table !== authOtpChallenges) return [];
            if ("attempts" in values) {
              if (state.consumedAt || state.attempts >= 5) return [];
              state.attempts += 1;
              return [{ id: "challenge-id", codeHash: storedHash }];
            }
            if (state.consumedAt) return [];
            state.consumedAt = values.consumedAt;
            return [{ id: "challenge-id" }];
          },
        }),
      }),
    }),
  };
  return { tx, state };
}

test("email OTPs are six digits and hashes are bound to email and purpose", async () => {
  const first = generateOtp();
  assert.match(first, /^\d{6}$/);
  const secret = "a".repeat(32);
  const hash = await hashEmailOtp("player@example.test", "signup", first, secret);
  assert.equal(hash, await hashEmailOtp("player@example.test", "signup", first, secret));
  assert.notEqual(hash, await hashEmailOtp("other@example.test", "signup", first, secret));
  assert.notEqual(hash, await hashEmailOtp("player@example.test", "password_reset", first, secret));
  assert.equal(constantTimeEqual(hash, hash), true);
  const differentHash = `${hash[0] === "0" ? "1" : "0"}${hash.slice(1)}`;
  assert.equal(constantTimeEqual(hash, differentHash), false);
});

test("OTP verification counts invalid attempts and consumes a correct code once", async () => {
  const codeHash = "c".repeat(64);
  const now = new Date();
  const failed = otpTransaction(codeHash);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal(await consumeEmailOtp(failed.tx, "player@example.test", "signup", "d".repeat(64), now), false);
  }
  assert.equal(failed.state.attempts, 5);
  assert.equal(await consumeEmailOtp(failed.tx, "player@example.test", "signup", codeHash, now), false);

  const valid = otpTransaction(codeHash);
  assert.equal(await consumeEmailOtp(valid.tx, "player@example.test", "signup", codeHash, now), true);
  assert.ok(valid.state.consumedAt instanceof Date);
  assert.equal(await consumeEmailOtp(valid.tx, "player@example.test", "signup", codeHash, now), false);
});

test("password reset activates a verified legacy account and revokes old tokens", async () => {
  const state = { attempts: 0, status: "RESET_REQUIRED", authVersion: 0 };
  const tx = {
    update: (table) => ({ set: (values) => ({ where: () => ({
      returning: async () => {
        if (table === authOtpChallenges) {
          if ("attempts" in values) { state.attempts += 1; return [{ id: "challenge", codeHash: "a".repeat(64) }]; }
          return [{ id: "challenge" }];
        }
        state.status = values.status;
        state.authVersion += 1;
        state.passwordHash = values.passwordHash;
        return [{ id: "user" }];
      },
    }) }) }),
    select: () => ({ from: () => ({ where: () => ({ limit: async () => [{ id: "user" }] }) }) }),
  };
  assert.equal(await resetPasswordWithOtp({ transaction: (run) => run(tx) },
    "player@example.test", "a".repeat(64), async () => "new-hash", new Date()), true);
  assert.equal(state.status, "ACTIVE");
  assert.equal(state.authVersion, 1);
  assert.equal(state.passwordHash, "new-hash");
});

test("failed email delivery restores an earlier OTP in the transaction", async () => {
  const previous = { codeHash: "old", lastSentAt: new Date(Date.now() - 61_000) };
  let challenge = previous;
  const db = {
    transaction: async (run) => {
      const before = challenge;
      try {
        return await run({
          execute: async () => undefined,
          select: () => ({ from: () => ({ where: () => ({ limit: async () => [challenge] }) }) }),
          insert: () => ({ values: (values) => ({
            onConflictDoUpdate: async () => { challenge = values; },
          }) }),
        });
      } catch (error) {
        challenge = before;
        throw error;
      }
    },
  };
  await assert.rejects(saveEmailOtpChallenge(db, "player@example.test", "password_reset",
    "new", new Date(), new Date(Date.now() + 600_000), async () => { throw new Error("delivery failed"); }),
  /delivery failed/);
  assert.equal(challenge, previous);
});

test("password-reset cooldown and provider failure do not disclose account existence", async () => {
  let challenge;
  let sent = 0;
  let status = "RESET_REQUIRED";
  const db = {
    select: () => ({ from: () => ({ where: async () => [{ status }] }) }),
    transaction: async (run) => {
      const before = challenge;
      try {
        return await run({
          execute: async () => undefined,
          select: () => ({ from: () => ({ where: () => ({ limit: async () => challenge ? [challenge] : [] }) }) }),
          insert: () => ({ values: (values) => ({
            onConflictDoUpdate: async () => { challenge = values; },
          }) }),
        });
      } catch (error) {
        challenge = before;
        throw error;
      }
    },
  };
  const env = { RESEND_API_KEY: "test-key", EMAIL_FROM: "SportSync <no-reply@example.test>" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { sent += 1; return new Response(null, { status: 200 }); };
  try {
    assert.equal(await sendEmailOtp(db, "player@example.test", "password_reset", "s".repeat(32), env), undefined);
    assert.equal(await sendEmailOtp(db, "player@example.test", "password_reset", "s".repeat(32), env), undefined);
    assert.equal(sent, 1);
    challenge.lastSentAt = new Date(Date.now() - 61_000);
    const previous = challenge;
    globalThis.fetch = async () => { sent += 1; return new Response("private detail", { status: 500 }); };
    const log = console.error;
    let message = "";
    console.error = (value) => { message = value; };
    try {
      assert.equal(await sendEmailOtp(db, "player@example.test", "password_reset", "s".repeat(32), env), undefined);
    } finally {
      console.error = log;
    }
    assert.equal(challenge, previous);
    assert.equal(message, "Password reset email delivery failed");
    status = "SUSPENDED";
    assert.equal(await sendEmailOtp(db, "player@example.test", "password_reset", "s".repeat(32), env), undefined);
    assert.equal(sent, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Resend email delivery sends OTP without exposing provider response details", async () => {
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
    }, "player@example.test", "012345", "signup");
    assert.equal(requestUrl, "https://api.resend.com/emails");
    assert.equal(requestOptions.headers.Authorization, "Bearer test-key");
    const body = JSON.parse(requestOptions.body);
    assert.deepEqual(body.to, ["player@example.test"]);
    assert.match(body.text, /012345/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("email OTP delivery reports missing configuration and provider failures", async () => {
  await assert.rejects(sendOtpEmail({}, "player@example.test", "123456", "signup"), { status: 503 });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(null, { status: 500 });
  try {
    await assert.rejects(sendOtpEmail({
      RESEND_API_KEY: "test-key",
      EMAIL_FROM: "SportSync <no-reply@example.test>",
    }, "player@example.test", "123456", "password_reset"), { status: 502 });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("OTP endpoints validate inputs in the Worker before accessing a database", async () => {
  const requests = [
    ["/users/sendSignUpOtp", { email: "invalid" }],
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

test("OTP endpoints reject an untrusted origin in Node and Worker handlers", async () => {
  for (const handler of [app, worker]) {
    const response = await handler.fetch(new Request("https://sportsync.test/users/sendSignUpOtp", {
      method: "POST",
      headers: { Origin: "https://untrusted.test", "Content-Type": "application/json" },
      body: JSON.stringify({ email: "player@example.test" }),
    }), { AUTH_SECRET: "a".repeat(32) });
    assert.equal(response.status, 403);
  }
});
