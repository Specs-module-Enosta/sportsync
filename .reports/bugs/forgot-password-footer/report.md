# Report: Authentication footer and password recovery

- **Type:** Bug fix
- **Scope:** Full-stack
- **Branch(es):** `fix/auth-forgot-password-footer` (base: `develop`)
- **Slug:** `forgot-password-footer`
- **Date:** `2026-12-30`
- **Status:** Done
- **Report path:** `.reports/bugs/forgot-password-footer/report.md`

## Summary

The shared support footer is now hidden on login, signup, and password recovery routes. The login form links to `/quen-mat-khau`, and existing footer behavior on other non-admin routes is unchanged. The `EMAIL_FROM` configuration and likely runtime causes of the reported configuration error were explained. Email settings in the backend example file use placeholders only; no backend email behavior was changed.

## Acceptance Criteria

| # | Acceptance Criterion | Status | Notes |
|---|---|---|---|
| AC-1 | Hide the shared footer on login, signup, and password recovery routes. | Done | Added authentication-route exclusion in `apps/frontend/src/App.tsx`. |
| AC-2 | Preserve the existing footer on other applicable routes. | Done | Verified the home route still renders its footer with public settings available. |
| AC-3 | Explain `EMAIL_FROM` and the configuration error without exposing values. | Done | Described the sender identity and the need for the backend runtime to receive both email settings. |
| AC-4 | Keep example configuration safe. | Done | Replaced the value in the email API-key example with a placeholder. |
| AC-5 | Link to password recovery from login. | Done | Added an accessible route link beside the password label. |
| AC-6 | Restore the local Docker frontend port. | Done | Frontend is mapped to `127.0.0.1:5173` and backend CORS allows that origin. |

## Implementation Status

- **Overall:** Done
- **BE checks:** N/A (only `.env.example` changed; no backend code changed)
- **FE checks (`npm run typecheck`, `npm run lint`, `npm run build`):** Pass
- **Docker:** `docker compose up --build -d` and `docker compose up -d --force-recreate backend frontend` -> Pass; frontend and `/api/health` returned 200 at port 5173.
- **Unimplemented / partial ACs:** None
- **Deviations from plan:** None

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| FE | M | `apps/frontend/src/App.tsx` | Exclude authentication routes from rendering the global support footer. |
| FE | M | `apps/frontend/src/pages/public/SignIn.tsx` | Add a link from sign-in to password recovery. |
| BE | M | `apps/backend/.env.example` | Use a safe placeholder for the email API-key example and document sender configuration. |
| FE / BE | M | `compose.yaml` | Restore frontend host port 5173 and align backend CORS origin. |
| FE / BE | M | `README.md`, `apps/frontend/README.md`, `apps/backend/README.md`, `apps/frontend/vite.config.ts` | Document the restored local frontend URL and trusted-origin behavior. |
| FE | A | `apps/frontend/reports/tasks/2026-12-30-forgot-password-footer.md` | Frontend task report. |
| FE | A | `.reports/bugs/forgot-password-footer/acceptance-criteria.md` | Acceptance criteria. |
| FE | A | `.reports/bugs/forgot-password-footer/report.md` | Unified bug report. |

## Review Results

- **Verdict:** Approve
- **AC satisfaction:** AC-1 Done, AC-2 Done, AC-3 Done, AC-4 Done, AC-5 Done, AC-6 Done

### Findings

**Critical**
- None

**High**
- None

**Medium**
- None

**Low / Nitpicks**
- None

## Testing Results

### Unit / Build / Bundle Checks

- Frontend `npm run typecheck` -> Pass
- Frontend `npm run lint` -> Pass
- Frontend `npm run build` -> Pass
- Browser check with public settings stub -> authentication routes rendered 0 global footers; `/` rendered 1. Sign-in recovery link navigated to `/quen-mat-khau`.
- On the Docker browser check, sign-in rendered the recovery link without a footer. The signup route served its application shell and module successfully, but remained on the Suspense loading state in the browser tool, so its rendered form was not visually confirmed.

### API / Integration Checks

- N/A. No API behavior was changed.

## Open Items / Follow-ups

- `EMAIL_FROM` must be a sender identity accepted/verified by the email provider, for example `SportSync <no-reply@your-verified-domain.com>`.
- The reported 503 configuration response means the running backend did not receive `RESEND_API_KEY` or `EMAIL_FROM`. Values in a local `.env` file do not prove that a separate container or Worker runtime received them; check the environment of the backend process and restart it after updating configuration.
- The `.env` sender setting currently matches the example placeholder. Replace it with an address on a domain verified with the provider. No secret values were included in this report.
- If the replaced example value was a live provider credential, revoke it and issue a new one.
