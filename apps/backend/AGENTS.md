# AGENTS.md

Backend service for Sportsync: TypeScript ESM (Node >=24, CI uses Node 24) in a single package (monorepo at `Specs-module-Enosta/sportsync`; `develop` is the default/production branch, `staging` is the staging branch). Hono + Drizzle ORM + Neon PostgreSQL, deployed as a Cloudflare Worker and runnable as a Node server.

## Entrypoints & architecture

- `src/app.ts` is the single Hono app shared by both runtimes: strict single-origin CORS middleware, `GET /health`, `GET /health/ready` (Neon `SELECT 1`; 503 when `DATABASE_URL` missing/unreachable), `GET /users/:id`, JSON 404, and `onError` (HTTPException → `{ error: message }` with its status; unexpected errors logged and returned as 500).
- `src/worker.ts` → `dist/worker.js`: default export of `app` for Cloudflare Workers (`wrangler.jsonc` `main`). Fetch API + `@neondatabase/serverless` Pool through `drizzle-orm/neon-serverless`; no `nodejs_compat`, so avoid Node built-ins.
- `src/server.ts` → `dist/server.js`: Node entry using `@hono/node-server` `createAdaptorServer`, passing `process.env` as env. `PORT` defaults to `3000`, must be an integer 1–65535 or startup throws; binds `0.0.0.0`; graceful `SIGTERM`/`SIGINT`.
- Adding or changing a route in `app.ts`/modules changes both runtimes automatically; do not duplicate handlers per runtime. Add coverage for both Node and Worker paths as in `test/app.test.mjs`.
- `src/modules/users/`: `users.routes.ts` → `users.service.ts` → `users.repository.ts` → `src/db/client.ts` (`withDb(databaseUrl, run)`, a per-call `Pool` on `drizzle-orm/neon-serverless`, closed when finished). The DB client is created per request from `c.env.DATABASE_URL`. Schema files are in `src/db/schema/` (15 tables + relations exported from `index.ts`); committed migrations are in `src/db/migrations/`; seed accounts are in `src/db/seeds/accounts.ts`; Zod schemas are in `users.schema.ts`. `GET /users/:id` takes a UUID, returns only `{ id, reputation_score }` (never `password_hash`), and has no authentication; `POST /users` was removed.
- `src/types.ts` defines `AppEnv` bindings (`DATABASE_URL?`, `CORS_ALLOWED_ORIGIN?`). `neon.ts` is the Neon branch config (`@neon/config/v1`; `auth: false`; new non-default branches get `ttl: "7d"`).

## Commands

- Install: `npm ci`
- Typecheck: `npm run lint` (`tsc --noEmit`; no ESLint/Prettier in this package)
- Build: `npm run build` (`tsc` → `dist/`)
- Test: `npm test` (runs build, then `node --test test/*.test.mjs`)
- Single test file: run `npm run build`, then `node --test test/app.test.mjs`
- Single test by name: run `npm run build`, then `node --test --test-name-pattern="<pattern>" test/app.test.mjs`
- Dev from source: `npm run dev:node` (`tsx watch --env-file=.env src/server.ts`; reloads on changes and loads `.env`)
- Dev from dist: `npm run dev` (`npm run build && node --watch dist/server.js`) — builds once and does not re-run `tsc` on `.ts` edits or load `.env`
- Docker dev command: `npm run dev:docker` (`tsx watch src/server.ts`; does not load `.env`)
- Start built server: `npm start` (run `npm run build` first)
- Database: `npm run db:generate` (create migration from `src/db/schema/index.ts`), `npm run db:migrate` (apply to `DATABASE_URL`; `drizzle.config.ts` loads `.env` if present, or uses the injected environment variable), `npm run db:seed` (`tsx --env-file=.env src/db/seeds/accounts.ts`; idempotently inserts 3 dev accounts: `PLAYER`, `VENUE_OWNER`, `ADMIN`)
- Worker bundle check (build first): `npx wrangler deploy --dry-run --env staging` or `--env production`
- Docker build: `docker build -t sportsync-backend .`

## Gotchas

- Tests import compiled `../dist/*.js`; build before running `node --test` directly or you test stale output. `test/app.test.mjs` starts an ephemeral Node server on `127.0.0.1:0` with `{}` bindings, calls the Worker handler directly, and needs no external DB/network.
- `tsconfig.json` uses `module`/`moduleResolution: NodeNext`; relative TypeScript imports require `.js` extensions (e.g. `./app.js`).
- The shell tool on this Windows host is PowerShell 5.1: `&&` is a parser error for direct commands; run builds/tests as separate commands (npm's internal `&&` still works via `npm test`).
- `GET /users/:id` and `/health/ready` return 503 when `DATABASE_URL` is absent. Deployment applies committed migrations to the selected environment before publishing the Worker. `0001_full_schema.sql` preserves legacy users' old IDs/names and marks those accounts `RESET_REQUIRED`; a secure password-reset flow is still required.
- `.env` is gitignored and may contain real Neon credentials; never commit or print it. Check which branch/database `DATABASE_URL` targets before running `db:migrate` (a local `.env` may point at production).
- CORS compares the request `Origin` exactly against `CORS_ALLOWED_ORIGIN`: allowed preflight returns 204, missing/disallowed preflight returns 403 JSON with no `Access-Control-Allow-Origin`, and `Vary: Origin` is appended to every response. Missing `DATABASE_URL` yields `/health/ready` 503 `database: "not_configured"` and `GET /users/:id` 503 `{ error: "Database not configured" }`.
- Docker: the production `Dockerfile` is a multi-stage `node:24-alpine` build. Build stage runs `npm ci --foreground-scripts` then `npm run build`; runtime stage copies package manifests, installs production dependencies only (`npm ci --omit=dev --foreground-scripts`), copies `dist/` from the build stage with `node` ownership, runs as `USER node`, exposes port `3000`, healthchecks `/health` via Node fetch, and runs `node dist/server.js`. Keep runtime imports in `dependencies` (not `devDependencies`) or the runtime image will fail. `Dockerfile.dev` does not copy `src/` and relies on a bind mount. There is no Docker Compose file in this workspace. `.github/workflows/ci.yml` publishes `ghcr.io/specs-module-enosta/sportsync-monorepo-backend` on pushes to `develop`/`staging` after backend CI passes, and on manual dispatch when `publish_images` is true. `staging` (staging) pushes are tagged `staging`, `sha-<short>`; `develop` (production) pushes are tagged `develop`, `latest`, `sha-<short>`. The image name is prefixed with `sportsync-monorepo-` because the old `sportsync-backend` GHCR package belongs to the previous standalone repository and rejects this repository's `GITHUB_TOKEN`.

## CI/CD

- `.github/workflows/ci.yml` is the single CI/CD workflow and maps `staging` → staging and `develop` → production (`develop` is the default/production branch; feature branches merge into `develop`). It runs on PRs and pushes to `develop`/`staging` plus `workflow_dispatch` with backend `npm ci` → lint → test → build → reject destructive migration SQL → migrate a disposable PostgreSQL service → `npx wrangler deploy --dry-run --env staging|production` (chosen from the branch/target), and frontend `npm ci` → typecheck → lint → optional tests → build. After successful checks on pushes (or manual dispatch with `publish_images` true), it publishes `ghcr.io/specs-module-enosta/sportsync-monorepo-backend` and `ghcr.io/specs-module-enosta/sportsync-monorepo-frontend`: `staging` pushes get `staging`, `sha-<short>` tags; `develop` pushes get `develop`, `latest`, `sha-<short>` tags. PRs never publish images.
- On backend pushes to `develop`/`staging`, after `backend-ci` passes, `deploy-backend` runs in GitHub Environment `production`/`staging`: `npm ci` → `npm run build` → `npm run db:migrate` (with `secrets.DATABASE_URL`) → `npx wrangler deploy --env <env>` (with `secrets.CLOUDFLARE_API_TOKEN` and `secrets.CLOUDFLARE_ACCOUNT_ID`) → retry smoke test of `/health/ready` (base URL from `vars.WORKER_URL` or the default `workers.dev` URL for that env). Required environment secrets: `DATABASE_URL`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. Enable required reviewers on the `production` environment to gate production deploys.
- Runtime Worker secrets (`AUTH_SECRET`, PayOS/Firebase keys, and `DATABASE_URL`) are configured once per environment with `npx wrangler secret put <NAME> --env staging|production`; they are not managed by CI. `CORS_ALLOWED_ORIGIN` lives in `wrangler.jsonc` `env.<env>.vars` so CI deploys preserve it (plain `--var` values from older manual deploys are dropped by `wrangler deploy`). Do not seed staging or production.
- `wrangler.jsonc` defines the Wrangler envs: the `staging` branch deploys `staging` (`sportsync-backend-staging`) and the `develop` branch deploys `production` (`sportsync-backend`).
- Cloudflare deploy, environment secrets and post-deploy smoke tests now live in this repository's `.github/workflows/ci.yml` (`deploy-backend` job, GitHub Environments `staging` and `production`); `CORS_ALLOWED_ORIGIN` is set per environment in `wrangler.jsonc` (`vars`) and `WORKER_URL` must be a bare origin in the GitHub environment variable. Other runtime secrets stay in Cloudflare via `wrangler secret put`.
