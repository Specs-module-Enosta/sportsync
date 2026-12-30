# Password reset by email OTP (backend)

- **Request:** Complete password recovery with a reset code sent by email.
- **Scope:** Backend
- **Branch:** `fix/auth-forgot-password-footer` (base: `develop`)
- **Outcome:** Added trusted-origin POST endpoints at `/users/forgotPassword` and `/users/resetPassword`. Codes use cryptographic generation and an HMAC-SHA-256 hash, expire after ten minutes, have five attempts and a one-minute resend cooldown, and are consumed once. Password changes are hashed and transactionally invalidate existing sessions through `auth_version`; verified `RESET_REQUIRED` accounts become active.
- **Database:** Added Drizzle schema and additive migration `0015_slim_slyde.sql`. **Not applied; database target awaiting confirmation.**
- **Email:** Uses `RESEND_API_KEY` and provider-accepted `EMAIL_FROM`; cooldown/provider failures return generic success rather than disclosing account existence, and delivery failures preserve any previous code. No real email was sent during validation.
- **Checks:** `npm run lint` pass; `npm test` pass (156 tests); `npx wrangler deploy --dry-run --env staging` pass; Docker `/health` HTTP 200.
- **Follow-up:** Confirm the intended database target before applying the migration; verify delivery with an approved sender.
