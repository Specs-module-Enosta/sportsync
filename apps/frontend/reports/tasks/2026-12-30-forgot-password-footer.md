# Forgot-password footer and email configuration

- **Request:** Explain `EMAIL_FROM` and why the email service can still be reported as unconfigured; remove the global footer from auth pages and add a forgot-password link to sign-in.
- **Outcome:** The footer is now suppressed on `/dang-nhap`, `/dang-ky`, and `/quen-mat-khau`. Sign-in links to password recovery. Docker frontend is restored to `127.0.0.1:5173`. `EMAIL_FROM` was explained as the sender name/address and the backend runtime requirements were clarified.
- **Branch:** `fix/auth-forgot-password-footer` (base: `develop`)
- **Changed files:** `src/App.tsx`, `src/pages/public/SignIn.tsx`, `../compose.yaml`, `vite.config.ts`, local setup docs; `../backend/.env.example` has safe email placeholders; related acceptance criteria and unified report at `.reports/bugs/forgot-password-footer/`.
- **Checks:** `npm run typecheck` pass; `npm run lint` pass; `npm run build` pass; Compose build and recreation pass; frontend and `/api/health` return HTTP 200 on port 5173. Browser confirmed the sign-in recovery link and no footer on sign-in; the signup route module served successfully but the browser tool remained on its loading fallback, so that route was not visually confirmed.
- **Limitations / follow-up:** No backend email behavior changed. Ensure the backend runtime receives `RESEND_API_KEY` and a provider-verified `EMAIL_FROM`; the sender setting is still the example placeholder. If the replaced value was a live provider credential, revoke it and create a new one. Do not copy secret values into reports.
