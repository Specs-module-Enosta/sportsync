# Direct Worker deploy in monorepo CI/CD

- Date: 2026-12-25
- Branch: `feat/ci-cd-direct-worker-deploy` (from `develop` @ `92f7b9c`)
- Request: add a direct `deploy-backend` job to `.github/workflows/ci.yml` (replace the `trigger-worker-deploy` dispatch to the missing `Specs-module-Enosta/Sportsync-deploy` repo) that deploys the Cloudflare Worker via GitHub Environments.

## Changes

- `.github/workflows/ci.yml`
  - Removed `trigger-worker-deploy` (dispatch to `Sportsync-deploy` via `SPORTSYNC_DEPLOY_REPO_TOKEN`).
  - Added `deploy-backend`:
    - `needs: [changes, backend-ci]`, `if: github.event_name == 'push' && needs.changes.outputs.backend == 'true'`.
    - `environment.name`: `production` when `github.ref_name == 'develop'`, otherwise `staging`.
    - `WORKER_ENV`: same mapping (`production` / `staging`).
    - Steps: checkout@v5 → `Check deploy configuration` (checks `DATABASE_URL`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; outputs `configured`, logs `::warning` and skips the remaining steps when any is missing) → setup-node@v5 (Node 24, npm cache for backend) → `npm ci` → `npm run build` → `npm run db:migrate` with `secrets.DATABASE_URL` → `npx wrangler deploy --env "$WORKER_ENV"` with Cloudflare secrets → retry smoke test of `$WORKER_URL/health/ready` (6 attempts × 5s; `vars.WORKER_URL` overrides the default production/staging `workers.dev` URL).
  - PRs and `workflow_dispatch` never run `deploy-backend`.
- Docs: `README.md`, `apps/backend/AGENTS.md`, `apps/backend/README.md` updated to describe the direct deploy job, required environment secrets, runtime Worker secrets (`wrangler secret put`), and removal of `Sportsync-deploy`/`SPORTSYNC_DEPLOY_REPO_TOKEN` guidance.

## Verification

- `actionlint .github/workflows/ci.yml`: OK
- `git diff --check`: OK
- YAML/expression review: environment name, `WORKER_ENV`, and smoke-test URL fallback all map `develop` → production and `staging` → staging.
- Remote run: not executed (not committed/pushed). Push to `develop`/`staging` before GitHub Environments/secrets exist is safe because the config-check step logs a warning and skips deploy steps instead of failing.

## Known limitations / follow-ups

- GitHub repo `Specs-module-Enosta/sportsync` currently has no Environments, Secrets or Variables, so `deploy-backend` will skip until configured:
  - Environment `staging`: secrets `DATABASE_URL`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (optional variable `WORKER_URL`).
  - Environment `production`: same secrets/variable; recommended Required reviewers on `production`.
- Jobs targeting an environment with Required reviewers wait for approval even when secrets are missing (GitHub evaluates environment protection before steps run).
- `npm run db:migrate` runs against the environment's `DATABASE_URL` on every backend push that changes backend/frontend/root files; Drizzle-kit only applies pending migrations.
- Worker runtime secrets (`CORS_ALLOWED_ORIGIN`, `AUTH_SECRET`, PayOS/Firebase keys) remain configured once per environment via `npx wrangler secret put --env staging|production`; `DATABASE_URL` must also exist as a Worker runtime secret (not managed by CI).
- Vercel branch mapping (`develop` = Production Branch, `staging` preview/domain) remains a Dashboard setting, not verifiable from the repo.
