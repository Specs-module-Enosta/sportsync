import assert from "node:assert/strict";
import { test } from "node:test";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import { constantTimeEqual, generateOtp, hashEmailOtp, sendOtpEmail } from "../dist/modules/system/auth/auth.otp.js";
import { authOtpChallenges } from "../dist/db/schema/index.js";
import { consumeEmailOtp } from "../dist/modules/system/auth/auth.repository.js";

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
