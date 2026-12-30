# Forgot-password footer and email configuration

- **Request:** Explain `EMAIL_FROM` and why the email service can still be reported as unconfigured; remove the global footer from the forgot-password page.
- **Outcome:** The footer is now suppressed on `/quen-mat-khau` only. `EMAIL_FROM` was explained as the sender name/address and the backend runtime requirements were clarified.
- **Branch:** `fix/auth-forgot-password-footer` (base: `develop`)
- **Changed files:** `src/App.tsx`; `../backend/.env.example` has safe email placeholders; related acceptance criteria and unified report at `.reports/bugs/forgot-password-footer/`.
- **Checks:** `npm run typecheck` pass; `npm run lint` pass; `npm run build` pass. Browser check with settings stub confirmed zero footers on the forgot-password route and one on the home route.
- **Limitations / follow-up:** No backend email behavior changed. Ensure the backend runtime receives `RESEND_API_KEY` and a provider-verified `EMAIL_FROM`; the sender setting is still the example placeholder. If the replaced value was a live provider credential, revoke it and create a new one. Do not copy secret values into reports.
