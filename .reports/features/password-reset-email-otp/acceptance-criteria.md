# Password reset by email OTP

- **Type:** Feature
- **Scope:** Full-stack
- **Branch:** `fix/auth-forgot-password-footer` (base: `develop`)
- **Slug:** `password-reset-email-otp`
- **Date:** `2026-12-30`

## Acceptance Criteria

1. **Request a reset code:** Given a valid email address, when a user submits the forgot-password form, the backend sends a six-digit code to an active or `RESET_REQUIRED` account and returns the same generic success response for unknown or inactive accounts, cooldowns, and mail-provider failures.
2. **Protect reset codes:** Given a delivered code, it is stored only as an HMAC hash, expires after ten minutes, allows at most five verification attempts, can be resent no more than once per minute, and can be consumed only once.
3. **Reset the password:** Given a valid email, code, and password, the backend validates the payload, hashes the new password, and atomically updates the password and increments the account authentication version.
4. **Invalidate existing sessions:** Given a password reset, all prior sessions for that account are rejected, and the user is asked to sign in again.
5. **Protect APIs and errors:** Both state-changing endpoints require a trusted origin; missing mail configuration is reported clearly, and provider error details are not exposed.
6. **Connect the UI:** The forgot-password and reset-password forms call the backend, retain the submitted email between steps, expose loading/error/success states, allow requesting a replacement code, and return the user to sign-in after success.
7. **Support deployment:** The database changes are delivered as an additive Drizzle migration and the email configuration and API behavior are documented.

## Non-goals

- Applying database migrations to any database.
- Verifying a production sender domain or sending a real email using deployment credentials.
- Changing password sign-in policy or introducing a general-purpose OTP framework.

## Risks and Follow-ups

- The new backend schema requires migration `0015_slim_slyde.sql` before the new endpoints can operate against a database.
- Resend requires `EMAIL_FROM` to identify a sender accepted by the provider.
- Email delivery could not be exercised against the configured provider in automated tests.
