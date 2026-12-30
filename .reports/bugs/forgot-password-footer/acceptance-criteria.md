# Acceptance criteria: Forgot-password footer and email configuration

1. **AC-1 — Hide the shared footer on password recovery:** Given a visitor opens `/quen-mat-khau`, when the page loads, then the global support footer is not rendered.
2. **AC-2 — Preserve other routes:** Given a visitor opens a non-admin route other than `/quen-mat-khau`, when the page loads with public settings available, then the existing global support footer remains rendered.
3. **AC-3 — Explain the sender setting:** Explain what `EMAIL_FROM` configures and what runtime conditions can produce the “email service is not configured” response, without exposing environment values.
4. **AC-4 — Keep example configuration safe:** Any email settings documented in `.env.example` use placeholders, never credentials.
