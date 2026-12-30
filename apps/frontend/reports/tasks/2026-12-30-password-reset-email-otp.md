# Password reset by email OTP (frontend)

- **Request:** Make forgot-password and reset-password screens complete and connected to the backend.
- **Scope:** Frontend
- **Branch:** `fix/auth-forgot-password-footer` (base: `develop`)
- **Outcome:** Forgot-password sends the submitted email to the API, shows loading/error feedback, and proceeds to reset-code entry. Reset-password carries the email, validates the six-digit code and matching password fields, submits the new password, and returns to sign-in with a success notice. The reset screen links back to request another code and uses the auth layout without the support footer.
- **API client:** Added `sendPasswordResetOtp` and `resetPassword` using the existing authenticated fetch conventions.
- **Checks:** `npm run typecheck` pass; `npm run lint` pass; `npm run build` pass.
- **Smoke:** Local Docker frontend `/quen-mat-khau` returned HTTP 200; a live email/password-reset test was not performed.
- **Follow-up:** Live end-to-end reset requires backend migration `0015_slim_slyde.sql` on a confirmed target and valid Resend sender configuration.
