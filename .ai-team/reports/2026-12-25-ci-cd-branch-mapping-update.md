# CI/CD branch mapping update: `staging` = staging, `develop` = production

- Date: 2026-12-25
- Branch: `fix/ci-cd-env-mapping` (from `develop` @ `caf368b`)
- Requested mapping: `staging` branch → staging environment; `develop` branch → production environment (`develop` is the default branch).

## Mapping implemented

| Branch | Environment | Wrangler env / Worker | GHCR tags | Frontend |
|---|---|---|---|---|
| `staging` | staging | `staging` → `sportsync-backend-staging` | `staging`, `sha-<short>` | Vercel Preview → `sportsync-frontend-staging.vercel.app` → staging Worker proxy |
| `develop` | production | `production` → `sportsync-backend` | `develop`, `latest`, `sha-<short>` | Vercel Production → `sportsync-frontend.vercel.app` → production Worker proxy |

## Changes

- `.github/workflows/ci.yml`
  - `push` and `pull_request` branches changed from `[develop, main]` to `[develop, staging]`.
  - Backend Wrangler dry-run env: `production` when target/base ref is `develop`, otherwise `staging`.
  - Publish tag rules (backend + frontend): `staging` tag only on `refs/heads/staging`; `latest` tag only on `refs/heads/develop`; branch tag and `sha-<short>` always included.
  - `trigger-worker-deploy` `WORKER_ENV` = `production` on `develop`, `staging` otherwise; dispatch payload includes `environment`.
- Docs updated to the new mapping: `README.md`, `apps/backend/AGENTS.md`, `apps/backend/README.md`, `apps/frontend/docs/ci-cd.md`, `apps/frontend/.agents/skills/frontend/SKILL.md`, `apps/backend/.agents/skills/backend/SKILL.md`, `.agents/skills/feature-development/SKILL.md`.
- `wrangler.jsonc` and `vercel.json` unchanged: their env/host rules already route `staging` → staging Worker and production host → production Worker; branch selection happens in CI and Vercel project settings.

## Verification

- `actionlint .github/workflows/ci.yml`: OK
- `git diff --check`: OK
- Remote runs: not executed for this mapping yet (not pushed).

## External settings required

- Vercel project: set **Production Branch** to `develop`; assign domain `sportsync-frontend-staging.vercel.app` to the `staging` branch preview.
- Create/push remote branch `staging` (does not exist on origin yet).
- Backend Worker auto-deploy still blocked by missing `Specs-module-Enosta/Sportsync-deploy` (404) and unset `SPORTSYNC_DEPLOY_REPO_TOKEN`.
- Use `npx wrangler deploy --dry-run --env production` for production checks (the root `npm run worker:dry-run` script still validates staging).
