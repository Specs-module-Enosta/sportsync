# Report: JWT login, email OTP, and password recovery

- **Type:** Feature
- **Scope:** Full-stack
- **Branch(es):** `fix/login-with-jwt` (base: `develop`)
- **Slug:** `login-otp-password-reset`
- **Date:** 2026-12-30
- **Status:** Partial
- **Report path:** `.reports/features/login-otp-password-reset/report.md`

## Summary

Implemented JWT bearer sign-in/signup with an HttpOnly cookie for existing browser API compatibility, email OTP verification for registration, and OTP-based password reset through Resend. OTPs are HMAC-hashed, expire after 10 minutes, allow five verification attempts, and are throttled to one send per minute per email and flow. Login/signup no longer render the support footer. The code and migration are ready, but live email delivery requires Resend configuration and the additive migration has not been applied.

## Acceptance Criteria

| # | Acceptance Criterion | Status | Notes |
|---|---|---|---|
| AC-1 | Issue and validate JWTs; revoke old auth versions on sign-out/password changes. | Done | Bearer JWT and legacy signed-cookie authentication supported in shared Node/Worker middleware. |
| AC-2 | Require verified email OTP before signup. | Done | Signup creates user and wallet transactionally after consuming a valid OTP. |
| AC-3 | Request password-reset OTP and reset password securely. | Done | Generic request response; reset consumes OTP and invalidates prior sessions. |
| AC-4 | Link the login flow to password recovery and hide footer on login/signup. | Done | Browser route check confirmed auth pages omit the footer. |
| AC-5 | Add migration/docs/configuration and verify both runtimes. | Partial | Additive migration and docs are ready; Resend environment values and database migration remain deployment prerequisites. |

## Implementation Status

- **Overall:** Partial (code complete; deployment prerequisites remain)
- **BE checks (`npm run lint`, `npm test`, `npm run build`, `wrangler --dry-run`):** Pass
- **FE checks (`npm run typecheck`, `npm run lint`, `npm run build`):** Pass
- **Unimplemented / partial ACs:** Configure `RESEND_API_KEY` and `EMAIL_FROM`; apply `0013_auth_email_otp.sql` through the approved deployment/database workflow.
- **Deviations from plan:** None. No `db:migrate`, deploy, commit, or push was run.

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| BE | M/A | `apps/backend/src/modules/system/auth/*` | JWT, OTP email, routes, validation, transactional account/password operations. |
| BE | A | `apps/backend/src/db/schema/system/auth.ts` | OTP challenge table. |
| BE | M/A | `apps/backend/src/db/migrations/0013_auth_email_otp.sql` and `meta/*` | Additive migration and Drizzle metadata. |
| BE | M | `apps/backend/src/middlewares/auth.ts`, `apps/backend/src/types.ts` | JWT bearer and session-version verification. |
| BE | M | `apps/backend/.env.example`, `apps/backend/docs/authentication.md` | Resend setup and API contract. |
| BE | M/A | `apps/backend/test/*` | JWT, OTP, route, and migration coverage. |
| FE | M | `apps/frontend/src/lib/auth-api.ts` | Bearer token handling and OTP API methods. |
| FE | M | `apps/frontend/src/pages/public/SignIn.tsx`, `SignUp.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx` | Functional login, signup verification, and password reset forms. |
| FE | M | `apps/frontend/src/App.tsx` | Hide support footer only on login/signup. |
| FE | M | `apps/frontend/src/pages/public/PrivacyPolicy.tsx` | Reflect required email and OTP processing. |

## Review Results

- **Verdict:** Approve
- **AC satisfaction:** AC-1 Done, AC-2 Done, AC-3 Done, AC-4 Done, AC-5 Partial (deployment setup)

### Findings

**Critical**
- None.

**High**
- None.

**Medium**
- None.

**Low / Nitpicks**
- None.

## Testing Results

### Unit / Build / Bundle Checks
- Backend: `npm --prefix apps/backend run lint` -> Pass
- Backend: `npm --prefix apps/backend test` -> Pass (223 passed, 0 failed, 3 skipped)
- Worker: `npx wrangler deploy --dry-run --env staging` from `apps/backend` -> Pass
- Frontend: `npm --prefix apps/frontend run typecheck` -> Pass
- Frontend: `npm --prefix apps/frontend run lint` -> Pass
- Frontend: `npm --prefix apps/frontend run build` -> Pass
- `git diff --check` -> Pass

### API / Integration Checks
- Auth JWT and OTP validation / trusted-origin checks: Node shared app and Worker handlers -> Pass
- Local browser route check: login/signup omit footer; forgot-password retains footer -> Pass
- Live Resend email and database migration: Not run; required credentials/database target are not configured/authorized here.

## Open Items / Follow-ups

- Configure Resend `RESEND_API_KEY` and `EMAIL_FROM` in the backend runtime secret store (never in frontend variables).
- Apply the additive migration `apps/backend/src/db/migrations/0013_auth_email_otp.sql` to the intended database after confirming the target.
- No commit, push, merge, or deployment was performed.
