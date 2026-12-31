# Acceptance criteria: Forgot-password footer and email configuration

1. **AC-1 — Hide the shared footer on authentication routes:** Given a visitor opens `/dang-nhap`, `/dang-ky`, or `/quen-mat-khau`, when the page loads, then the global support footer is not rendered.
2. **AC-2 — Preserve other routes:** Given a visitor opens a non-admin route outside the authentication routes, when the page loads with public settings available, then the existing global support footer remains rendered.
3. **AC-3 — Explain the sender setting:** Explain what `EMAIL_FROM` configures and what runtime conditions can produce the “email service is not configured” response, without exposing environment values.
4. **AC-4 — Keep example configuration safe:** Any email settings documented in `.env.example` use placeholders, never credentials.
5. **AC-5 — Link to password recovery:** Given a visitor is on `/dang-nhap`, when they activate “Quên mật khẩu?”, then the app navigates to `/quen-mat-khau`.
6. **AC-6 — Restore the local Docker frontend port:** Given the Docker dev stack is running, when a developer opens the frontend, then it is available at `http://127.0.0.1:5173` and the backend allows that origin.
