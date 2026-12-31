# Frontend task report: JWT login, email OTP, and password recovery

- **Branch:** `fix/login-with-jwt` (base: `develop`)
- **Date:** 2026-12-30
- **Outcome:** Frontend auth flow implemented and built successfully.

## Request and changes

Complete JWT login, signup email OTP, and forgot-password flow, and remove the footer from login/signup.

- Added access-token handling in memory and OTP API methods in `src/lib/auth-api.ts`.
- Added the forgot-password link to sign-in; signup now requires email OTP before account creation.
- Replaced the placeholder forgot/reset pages with request-code and reset-password forms and visible loading/error/success states.
- Hid the shared footer only on `/dang-nhap` and `/dang-ky`.
- Updated privacy copy for required email and OTP processing.

## Changed files

- `src/App.tsx`
- `src/lib/auth-api.ts`
- `src/pages/public/SignIn.tsx`
- `src/pages/public/SignUp.tsx`
- `src/pages/public/ForgotPassword.tsx`
- `src/pages/public/ResetPassword.tsx`
- `src/pages/public/PrivacyPolicy.tsx`

## Verification

- `npm --prefix apps/frontend run typecheck` -> Pass
- `npm --prefix apps/frontend run lint` -> Pass
- `npm --prefix apps/frontend run build` -> Pass
- Local browser check -> Pass: login/signup routes do not show the support footer; forgot-password retains it.

## Limitations and follow-ups

- Live OTP interactions require the backend migration and Resend runtime configuration.
- No deploy, commit, or push was performed.
