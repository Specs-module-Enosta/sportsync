# AGENTS.md

Backend service for Sportsync: TypeScript ESM (Node >=24, CI uses Node 24) in a single package (monorepo at `Specs-module-Enosta/sportsync`; `develop` is the default/production branch, `staging` is the staging branch). Hono + Drizzle ORM + Neon PostgreSQL, deployed as a Cloudflare Worker and runnable as a Node server.

## 1. Scope of Changes
 
- **Change only what was requested.** Do not refactor, reformat, reorder imports, or perform opportunistic cleanup in files unrelated to the task.
- **Reuse before creating.** Search the codebase for an existing helper, component, service, or pattern before writing a new one.
- **Do not over-engineer.** Prefer simple, readable solutions. Do not add abstractions, configuration options, or interfaces that a small requirement does not need.
 
## 2. Architecture and Conventions
 
- **Follow the existing stack and conventions** described in [Project Context](#project-context), including directory structure, naming, error handling, and logging.
- **Do not add dependencies without approval.** Before installing a package, ask and explain why the libraries already in the repository cannot meet the need.
- **Do not modify protected areas** (see below).
 
### Protected Areas
 
Do not edit the following unless the user explicitly instructs you to:
 
- Database migrations that have already been applied: `<path>`
- CI/CD configuration: `<path>`
- Production environment configuration: `<path>`
- Auto-generated code: `<path>` (change the source or generator instead, then regenerate)
 
## 3. Verification and Quality
 
- **Never fabricate results.** Report a check as passing only after you have run the command and read its output. If a check could not be run, say so and explain why.
- **Fix root causes; do not hide failures.** Do not use empty `try/catch` blocks, `@ts-ignore`, `eslint-disable`, hardcoded fake data, or similar workarounds to silence errors or warnings or to make tests pass.
- **Surface uncertainty.** If a requirement is ambiguous or an assumption is unverified, do not guess silently. Stop and ask, or state the assumption clearly in your report.
 
## 4. Security and Data
 
- **Never access or expose secrets.** Do not open, copy, log, or hardcode the contents of `.env` files, credentials, API keys, or private keys.
- **Validate all external input.** Every endpoint, query, and operation that handles external input must use the project's existing validation and authorization mechanisms.
 
## 5. Workflow
 
### Plan Before Large Changes
 
If a change affects **three or more files**, or touches a **database schema or an API**, present a brief plan and wait for confirmation before editing any code.
 
### Report on Completion
 
End each task with a concise summary covering:
 
1. **Files changed**
2. **Reason** for each change
3. **Verification:** commands run and their actual results
4. **Review notes:** edge cases, assumptions, and open questions that need a reviewer's attention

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
- CI/CD runs `npm run db:seed` after migrations during backend deploys to staging and production. The seed uses the environment `DATABASE_URL` secret and updates the three seed accounts.
- `wrangler.jsonc` defines the Wrangler envs: the `staging` branch deploys `staging` (`sportsync-backend-staging`) and the `develop` branch deploys `production` (`sportsync-backend`).
- Cloudflare deploy, environment secrets and post-deploy smoke tests now live in this repository's `.github/workflows/ci.yml` (`deploy-backend` job, GitHub Environments `staging` and `production`); `CORS_ALLOWED_ORIGIN` is set per environment in `wrangler.jsonc` (`vars`) and `WORKER_URL` must be a bare origin in the GitHub environment variable. Other runtime secrets stay in Cloudflare via `wrangler secret put`.
