---
name: backend
description: "Use for Sportsync backend tasks: TypeScript/Hono API design and implementation, Neon/Drizzle schema and migrations, validation, auth/security, Cloudflare Worker and Node parity, testing, Docker, CI/CD, and debugging."
---

# Sportsync backend

Use this as the entry point for backend work. Apply only the sections relevant to the request. Follow `D:\Sportsync\AGENT_STANDARD.md` for the shared agent/report structure.

## Scope and baseline

- Read `AGENTS.md`, `README.md`, `package.json`, and the affected code/tests before changing anything. Source and configuration take precedence when documentation disagrees: the current app is a shared Hono app (`src/app.ts`) used by `src/worker.ts` and `src/server.ts`; do not assume the runtimes have separate route implementations.
- Inspect `src/types.ts`, `src/db/`, `src/modules/`, `wrangler.jsonc`, and `.github/workflows/` when the task touches bindings, data, or deployment.
- Preserve local changes. Inspect Git status before branch operations; never reset, stash, switch away from uncommitted work, or overwrite it without permission. Stay in this repository unless asked otherwise.
- Clarify unspecified endpoint semantics, role permissions, booking/payment flows, lifecycle transitions, and data-retention requirements. Do not infer contracts from frontend screens.

## Workflow: API and application structure

- Maintain the shared Hono app for Node and Worker. Keep route, validation, service, repository, and database responsibilities separate following `src/modules/users/` where appropriate. Do not introduce a framework or architecture layer without need.
- Follow existing file placement, naming, imports, and tests; do not scaffold a second backend layout or reorganize unrelated modules.
- Use TypeScript ESM with NodeNext relative `.js` imports; avoid Node-only APIs in shared app/Worker paths. Keep Worker compatible with Fetch APIs and Neon's HTTP driver; do not add `nodejs_compat` casually.
- Validate untrusted path/query/body input at the boundary (existing Zod conventions); handle malformed JSON, bad IDs, missing resources, conflicts, and unexpected failures with explicit status codes and safe JSON errors. Avoid leaking stack traces or database details.
- Preserve existing `/health`, `/health/ready`, JSON 404/error handling, and strict single-origin CORS semantics unless the task explicitly changes their contract. CORS is not authorization.
- Require explicit product/security requirements before exposing sensitive operations. `/users` currently has no authentication; do not treat it as production-safe or invent an auth model.

## Workflow: data and security

- Use Drizzle schema and migrations in `src/db/`; keep route → service → repository → database boundaries. Use development/test Neon branches for local database work, never production.
- For schema changes: update `src/db/schema.ts`, generate a migration with `npm run db:generate` only when the environment is configured safely, review the SQL and compatibility/rollback implications, and commit migration metadata with the schema. Do not run `npm run db:migrate` against any database without explicit authorization and confirmation of the target.
- Avoid destructive schema/data changes by default. Consider uniqueness, transactions where supported, concurrent requests, idempotency for payment-like operations, and backward compatibility of deployed API clients.
- Keep credentials out of code, logs, commits, and responses. `.env*`/`.dev.vars*` can contain secrets: do not open or print real credential files unnecessarily. Update `.env.example` with placeholders only. Bindings come from `c.env` in the shared app; Node passes `process.env` through its adapter.

## Verification

- Add focused tests for new behavior and failure cases. `test/app.test.mjs` imports compiled `dist/`, starts an ephemeral Node HTTP server, and invokes `worker.fetch` directly; test both entrypoints for changed API behavior. Do not rely on a real database for unit/API tests unless explicitly setting up an isolated test database.
- Run `npm run lint` (`tsc --noEmit`), `npm test` (builds before `node --test`), and `npm run build` for code changes. Record actual outcomes and explain any skipped check. For Worker compatibility changes, build and use Wrangler's staging dry run when feasible; never deploy as a substitute for a dry run.
- For Docker-related changes, inspect `Dockerfile`, `Dockerfile.dev`, and frontend `compose.yaml` as needed; the production image installs runtime dependencies. Test the affected image/startup path if Docker is available.
- Debug from reproduced evidence; make the smallest safe fix. Do not disable checks, remove tests, or mask errors to make a build pass.

## Delivery

- At the end of every task, create `reports/tasks/YYYY-MM-DD-<short-task-name>.md` in this backend repository, including documentation-only tasks. Include the request and outcome, branch/base branch, changed files, checks with actual outcomes (or why they were skipped), known limitations, and follow-ups. Do not include secrets. Give the report path in the final response.
- Use the shared branch format `<type>/<scope>-<short-kebab-description>` and, only when the user explicitly requests a commit, `<type>(<scope>): <imperative summary>`. Stage only task files. If operating as part of a new fullstack task, create this repository's branch from local `develop` before the first edit, after checking for uncommitted work; stop and ask if the tree is dirty or the base is unclear.
- Update API/environment/deployment documentation when public behavior changes. Summarize changed files, checks and results, and remaining risks.
- Branch mapping: `staging` is the staging branch and `develop` is the default/production branch. Do not merge, push, deploy, apply migrations, or change sibling repositories unless the user explicitly asks.
