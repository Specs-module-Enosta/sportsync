# Task Report: Add Full Name & Phone Fields to SignUp

- **Date:** 2026-12-25
- **Branch:** `fix/partner-role-polish` (based on `develop`)
- **Scope:** Frontend-only update per `frontend.md` boundary: added `Họ và tên` (`displayName`), `Số điện thoại` (`phone`), placeholders (`ban@email.com`, `09xx xxx xxx`), and eye show/hide password toggles to `/dang-ky` (`SignUp.tsx`), and updated `auth-api.ts` `signUp()` payload.

## Changed Files

- `src/ui/components/PasswordToggleButton.tsx` — Reusable accessible eye/eye-off toggle button.
- `src/lib/auth-api.ts` — Extended `signUp()` to pass optional `{ displayName, phone }`.
- `src/pages/public/SignUp.tsx` — Added `Họ và tên` and `Số điện thoại` fields with validation, placeholders, and password visibility toggles.

## Verification

- `npm run typecheck`, `npm run lint`, `npm run build` — verified in frontend container.
- `npm test`: Skipped — no test script defined in `package.json`.

## Follow-ups

- Backend `POST /users/signUp` (`sportsync-backend/src/modules/auth/auth.schema.ts`) currently only validates `{ email, password, role }` and ignores `displayName`/`phone`; update backend auth schema/repository if persistence on sign-up is desired.
