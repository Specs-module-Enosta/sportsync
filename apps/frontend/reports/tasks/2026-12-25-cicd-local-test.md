# Task report: CI/CD local test simulation

- Date: 2026-12-25
- Scope: Simulate `.github/workflows/ci.yml` jobs locally (Node v24.15.0, npm 11.14.1)
- Branch: `staging`

## Result: ALL CHECKS PASSED

### Backend CI (`apps/backend`)
| Step | Command | Status |
|------|---------|--------|
| Install | `npm ci` | ✅ passed |
| Lint (typecheck) | `npm run lint` (`tsc --noEmit`) | ✅ passed |
| Build | `npm run build` (`tsc`) | ✅ passed |
| Tests | `node --test test/*.test.mjs` | ✅ passed (108 tests, 0 fail) |

### Frontend CI (`apps/frontend`)
| Step | Command | Status |
|------|---------|--------|
| Install | `npm ci` | ✅ passed |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) | ✅ passed |
| Lint | `npm run lint` (eslint) | ✅ passed |
| Build | `npm run build` (Vite) | ✅ passed |

## Notes / limitations of this local simulation
- `wrangler deploy --dry-run` (Worker bundle validation) was **not run** locally: it requires Cloudflare credentials (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) which are GitHub secrets, not present locally.
- `db:migrate` against disposable PostgreSQL was **not run** locally: requires a Postgres service + `DATABASE_URL`; tests already cover DB-bound paths and pass without a live DB.
- Backend `deploy-backend` (GitHub Environment `production`/`staging`) requires `DATABASE_URL`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` secrets — not available locally.
- GHCR image publishing (`publish-backend` / `publish-frontend`) requires `packages: write` + `GITHUB_TOKEN` — not executed locally (no push authorized).

## Recommendation for the Vercel failure
The local CI/CD pipeline is healthy. The Vercel deployment failure (`dpl_6RpBZ3LwGTRh5D1uVDaEB5FCQiRY`) is therefore **Vercel-environment-specific**, most likely:
1. Missing frontend build-time env vars in Vercel (`VITE_FIREBASE_*`, `VITE_API_URL`, `VITE_APP_NAME`) — configure in Vercel Project Settings → Environment Variables for Production & Preview.
2. Vercel Root Directory misconfigured — should be `apps/frontend` (or `.` with root `vercel.json`).
3. Node version — ensure Vercel uses Node 24 (matching `engines` in `package.json`).

Run `npx vercel login` then `npx vercel inspect dpl_6RpBZ3LwGTRh5D1uVDaEB5FCQiRY --logs` to get the exact error.
