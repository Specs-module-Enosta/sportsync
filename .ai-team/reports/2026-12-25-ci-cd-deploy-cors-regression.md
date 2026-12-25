# Regression fix: CI deploy dropped `CORS_ALLOWED_ORIGIN` from Workers

- Date: 2026-12-25
- Branch: `fix/worker-cors-var` (from `develop` @ `84efc65`)
- Trigger: post-deploy audit of runs `51748640049` (develop/production) and `51748639801` (staging).

## Finding

- CI/CD jobs and Worker deploys succeed, and `/health/ready` returns 200 `database: connected` on both Workers.
- However, both live Workers rejected the frontend origins:
  - `OPTIONS` preflight → `403 {"error":"Origin not allowed"}`
  - `POST /users/signIn` (direct and via Vercel `/api` proxy) → `403 {"error":"Origin not allowed"}`
  - `Access-Control-Allow-Origin` / `Access-Control-Allow-Credentials` absent.
- Cause: the old `Sportsync-deploy` workflow passed `CORS_ALLOWED_ORIGIN` on the deploy command line (`--var CORS_ALLOWED_ORIGIN:...`). `wrangler deploy` replaces non-secret vars with `wrangler.jsonc`; the monorepo `wrangler.jsonc` did not declare `CORS_ALLOWED_ORIGIN`, so the first CI deploy removed it from both Workers.
- Additional production gap: `wrangler secret list --env production` only has `DATABASE_URL`; production Worker lacks `AUTH_SECRET` (and PayOS/Firebase secrets), so `GET /wallets/me` returns `503 {"error":"Authentication is not configured"}`. Staging has `AUTH_SECRET` and PayOS keys as secrets.

## Fix in this commit

- `apps/backend/wrangler.jsonc`: declare `CORS_ALLOWED_ORIGIN` in `env.staging.vars` (`https://sportsync-frontend-staging.vercel.app`) and `env.production.vars` (`https://sportsync-frontend.vercel.app`) so every CI deploy preserves it.
- Docs: `apps/backend/README.md`, `apps/backend/AGENTS.md` updated — `CORS_ALLOWED_ORIGIN` is managed in `wrangler.jsonc`; runtime secrets remain via `wrangler secret put`.

## Verification

- `npm run build`, `npm run lint`, `npm test` (108 tests): passed.
- `npx wrangler deploy --dry-run --env staging|production`: bindings now include `env.CORS_ALLOWED_ORIGIN` with the matching origin.
- `actionlint`/`git diff --check`: no workflow changes; clean.

## Remaining manual action

Production Worker is missing runtime secrets. Set them once from `apps/backend` with real production values:

```sh
npx wrangler secret put AUTH_SECRET --env production
npx wrangler secret put PAYOS_CLIENT_ID --env production
npx wrangler secret put PAYOS_API_KEY --env production
npx wrangler secret put PAYOS_CHECKSUM_KEY --env production
# optional: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
```

Staging already has `AUTH_SECRET` and PayOS secrets; only `CORS_ALLOWED_ORIGIN` was lost and is restored by deploying this commit.
