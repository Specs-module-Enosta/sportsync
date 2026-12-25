# Task report: direct Worker deploy in monorepo CI

- Date: 2026-12-25
- Branch: `feat/ci-cd-direct-worker-deploy` (from `develop`)
- Scope: root `.github/workflows/ci.yml` and docs; no backend source changes.

## Summary

- Replaced the `trigger-worker-deploy` job (dispatch to the missing `Sportsync-deploy` repo) with a `deploy-backend` job in `.github/workflows/ci.yml`.
- `deploy-backend` runs after `backend-ci` on backend-affecting pushes to `develop`/`staging`, using GitHub Environment `production` (from `develop`) or `staging` (from `staging`).
- Steps: config check (skips with warning if environment secrets missing) → Node 24 → `npm ci` → `npm run build` → `npm run db:migrate` with `secrets.DATABASE_URL` → `npx wrangler deploy --env "$WORKER_ENV"` with `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` → retry smoke test of `/health/ready`.
- Updated `README.md`, `apps/backend/AGENTS.md`, `apps/backend/README.md` (removed deploy-repo references, documented environment secrets and Worker runtime secrets).

## Verification

- `actionlint .github/workflows/ci.yml`: passed.
- `git diff --check`: passed.
- Remote workflow run: not executed (no push authorized).

## Limitations

- GitHub Environments `staging`/`production` and their secrets are not configured yet; the job logs a warning and skips deploy until they are.
- Worker runtime secrets still need `wrangler secret put` per environment.
- Vercel Production Branch / staging domain mapping is an external Dashboard setting.
