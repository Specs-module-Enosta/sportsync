# Report: Password reset with email OTP

- **Type:** Feature
- **Scope:** Full-stack
- **Branch(es):** `fix/auth-forgot-password-footer` (base: `develop`)
- **Slug:** `password-reset-email-otp`
- **Date:** `2026-12-30`
- **Status:** Partial
- **Report path:** `.reports/features/password-reset-email-otp/report.md`

## Summary

Implemented the password-recovery flow from the forgot-password and reset-password screens through the shared Node/Cloudflare Worker API. Active and legacy `RESET_REQUIRED` accounts can receive a time-limited, one-time email code through Resend; the backend stores an HMAC hash, applies resend and attempt limits, hashes the replacement password, and increments a version checked by authenticated requests to revoke existing sessions. Cooldown and delivery failures produce the same public response as unknown accounts; failed delivery rolls back the replacement code. An additive Drizzle migration is ready, but the database target has not yet been confirmed for execution.

## Acceptance Criteria

| # | Acceptance Criterion | Status | Notes |
|---|---|---|---|
| AC-1 | Request a reset code and avoid account enumeration in the response. | Done | Active and `RESET_REQUIRED` accounts can receive codes; unknown/inactive accounts, cooldown, and provider failures return the same generic success when mail configuration is present. |
| AC-2 | Protect codes with hashing, expiry, attempt limits, resend cooldown, and single-use semantics. | Done | HMAC-SHA-256, 10-minute expiry, five attempts, one-minute cooldown, and transactional consumption. |
| AC-3 | Validate and atomically apply the new password. | Done | Password is bcrypt-hashed and persisted in the OTP transaction; a verified `RESET_REQUIRED` account becomes active. |
| AC-4 | Invalidate existing sessions after password reset. | Done | `auth_version` is incremented and compared by auth middleware; legacy version-zero sessions remain compatible. |
| AC-5 | Protect endpoints and handle mail errors safely. | Done | Trusted-origin middleware covers both POST routes; provider details are not returned. |
| AC-6 | Connect both UI steps and their states. | Done | Forms call the API, carry the email, surface errors/loading, provide resend navigation, and return to sign-in on success. |
| AC-7 | Provide an additive migration and configuration/API docs. | Done | Migration and docs are present; applying migration and live sender validation remain deployment follow-ups. |

## Implementation Status

- **Overall:** Partial (user-requested migration awaits confirmation of the target database; live sender validation is also outstanding)
- **BE checks (`npm run lint`, `npm test`, `npm run build`, `wrangler --dry-run`):** Pass
- **FE checks (`npm run typecheck`, `npm run lint`, `npm run build`):** Pass
- **Unimplemented / partial ACs:** None in code (7/7); deployment and live delivery remain unverified.
- **Deviations from plan:** None

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| BE | A | `apps/backend/src/db/schema/auth.ts` | OTP challenge table definition. |
| BE | M | `apps/backend/src/db/schema/users.ts`, `apps/backend/src/db/schema/index.ts` | Add auth version and export OTP schema. |
| BE | A | `apps/backend/src/db/migrations/0015_slim_slyde.sql`, `apps/backend/src/db/migrations/meta/0015_snapshot.json` | Additive challenge table and user auth-version migration. |
| BE | A | `apps/backend/src/modules/auth/auth.otp.ts` | Generate/hash OTPs and send email with a bounded Resend request. |
| BE | M | `apps/backend/src/modules/auth/auth.repository.ts` | Persist, rate-limit, consume codes, roll back failed deliveries and update password/legacy status transactionally. |
| BE | M | `apps/backend/src/modules/auth/auth.service.ts`, `auth.controller.ts`, `auth.routes.ts`, `auth.schema.ts` | Validate and expose forgot/reset endpoints, preserve generic public responses and revoke prior sessions. |
| BE | M | `apps/backend/src/middlewares/auth.ts`, `apps/backend/src/types.ts` | Enforce session version and add mail bindings. |
| BE | A | `apps/backend/test/auth-otp.test.mjs` | OTP, session, delivery, validation, and origin coverage. |
| FE | M | `apps/frontend/src/lib/auth-api.ts` | Add API client functions. |
| FE | M | `apps/frontend/src/pages/public/ForgotPassword.tsx`, `ResetPassword.tsx`, `SignIn.tsx`, `apps/frontend/src/App.tsx` | Connect password-recovery UI and success notice; keep the reset route in the auth layout without the support footer. |
| BE / FE | M | `apps/backend/README.md`, `apps/frontend/README.md` | Document recovery endpoints, migration, and mail configuration. |

## Review Results

- **Verdict:** Approve with deployment follow-up
- **AC satisfaction:** 7/7 implemented; deployment follow-up outstanding

### Findings

**Critical**
- None

**High**
- None

**Medium**
- Deployment requires applying the additive migration before database-backed auth works with the updated schema. The user authorized migration execution but has not identified the database target; it was not run.
- Actual email delivery depends on a provider-accepted `EMAIL_FROM`; live delivery was not tested.
- Provider failures return generic success to prevent account enumeration; clients cannot distinguish a failed delivery from a request for a nonexistent account. Server logs include a generic failure message, not email or provider details.

**Low / Nitpicks**
- None

## Testing Results

### Unit / Build / Bundle Checks

- Backend `npm run lint` -> Pass
- Backend `npm test` -> Pass (156 tests)
- Backend `npx wrangler deploy --dry-run --env staging` -> Pass
- Frontend `npm run typecheck` -> Pass
- Frontend `npm run lint` -> Pass
- Frontend `npm run build` -> Pass
- Docker runtime smoke check -> Pass (`/health` and `/quen-mat-khau` both HTTP 200); rebuild/recreate not run

### API / Integration Checks

| Endpoint | Method | Expected | Actual | Result |
|---|---|---|---|---|
| `/users/forgotPassword` | POST | Reject invalid payload and untrusted origin before DB access | 400 / 403 in Node and Worker tests | Pass |
| `/users/resetPassword` | POST | Reject invalid payload and untrusted origin before DB access | 400 / 403 in Node and Worker tests | Pass |

## Open Items / Follow-ups

- Confirm the intended database target (local/dev, staging, or production) before running `npm run db:migrate`; authorization was given, but no target was specified.
- Confirm `EMAIL_FROM` is accepted/verified by Resend and test an actual reset email.
- Rebuild/recreate the local Docker stack and verify frontend/API health.
