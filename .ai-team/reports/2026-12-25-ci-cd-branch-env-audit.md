# CI/CD branch → environment audit

- Date: 2026-12-25
- Branch: `fix/ci-cd-env-mapping` (uncommitted, from `develop` @ `caf368b`)
- Expected mapping: `develop` → staging, `main` → production

## Verified working

- Remote run `51742980707` (push `caf368b` on `develop`) passed all jobs: changes, backend CI (lint/test/build/migration/PG18/Worker dry-run), frontend CI (typecheck/lint/build), publish backend, publish frontend, trigger-worker-deploy (skipped dispatch, no secret).
- GHCR publish succeeded; backend image pushed with `develop`, `latest`, `sha-caf368b` tags.
- Live staging endpoints: `https://sportsync-frontend-staging.vercel.app/` 200, `/api/health` 200, `https://sportsync-backend-staging.levanhuy06042003.workers.dev/health` 200, `/health/ready` → `database: connected`, CORS allows exactly `https://sportsync-frontend-staging.vercel.app`.
- Live production endpoints: `https://sportsync-frontend.vercel.app/` 200, `/api/health` 200, `https://sportsync-backend.levanhuy06042003.workers.dev/health` 200, `/health/ready` → `database: connected`, CORS allows exactly `https://sportsync-frontend.vercel.app`.
- `wrangler.jsonc` maps `staging` → `sportsync-backend-staging`, `production` → `sportsync-backend`, with matching PayOS return/cancel URLs.
- `vercel.json` rewrites production host to production Worker and other hosts (staging) to staging Worker.

## Problems found and fixed on branch

1. **`latest` tag pointed to staging.** Both publish jobs used `type=raw,value=latest,enable={{is_default_branch}}`; the default branch is `develop` (staging), so `latest` tracked staging images.
   - Fixed: `staging` tag on default branch (`develop`), `latest` only on `refs/heads/main`. Result: `develop` → `develop` + `staging` + `sha-*`; `main` → `main` + `latest` + `sha-*`.
2. **Wrangler dry-run always validated staging**, even on `main`/PRs into `main`.
   - Fixed: `--env staging` for `develop`/PRs to `develop`, `--env production` for `main`/PRs to `main`.
3. **Deploy dispatch payload had no environment field.**
   - Fixed: added `"environment":"staging|production"` derived from `github.ref_name`.

## Problems not fixable in this repository (need user action)

1. **Backend Worker auto-deploy is not operational from CI.** `trigger-worker-deploy` dispatches `Specs-module-Enosta/Sportsync-deploy`, which returns 404 (repo does not exist), and secret `SPORTSYNC_DEPLOY_REPO_TOKEN` is unset. Workers are currently reachable, but pushes to `develop`/`main` do not update them automatically.
2. **`main` branch does not exist on remote yet** (only `develop`). The production path (push `main`, GHCR `main`/`latest`, Worker `--env production` dry-run) has not been exercised.
3. **No repo Actions variables** `VITE_API_URL` / `VITE_APP_NAME`; GHCR frontend image is built with empty build args (app falls back to `SportSync` name and relative API base).
4. **No GitHub Environments** (`Sportsync`, `production`) configured on this repo; docs assume they live in the missing deploy repo.
5. Frontend deployment remains Vercel Git integration, not GitHub Actions; branch mapping must be enforced by Vercel project settings (cannot verify from repo).

## Verification of this change

- `actionlint .github/workflows/ci.yml`: OK
- `git diff --check`: OK
- Remote runs for this branch: not run (not committed/pushed)
