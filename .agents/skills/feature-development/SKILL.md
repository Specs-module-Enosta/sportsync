---
name: feature-development
description: Develop or fix a feature end-to-end for SportSync FE (React/TS/Vite/Tailwind), BE (TypeScript/Hono/Drizzle/Neon on Node & Cloudflare Worker), or full-stack using a structured BA -> Implement -> Review -> Test -> Report pipeline.
---

# SportSync Feature Delivery Workflow

Use this skill when the user asks to develop/implement/fix a feature or bug and wants the full pipeline (BA -> developer -> reviewer -> tests -> report). Do not use for trivial edits or pure questions.

## Repositories & Tech Stack

- **Backend (`sportsync-backend`):** TypeScript ESM (Node 24), Hono (`src/app.ts` shared by `src/server.ts` and `src/worker.ts`), Drizzle ORM + Neon PostgreSQL, Zod validation. Follow `sportsync-backend/.agents/skills/backend/SKILL.md`.
- **Frontend (`sportsync-frontend`):** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, `@subframe/core`. Follow `sportsync-frontend/.agents/skills/frontend/SKILL.md`.
- **Local Docker Dev:** Run commands inside `docker compose -f sportsync-frontend/compose.yaml exec -T backend|frontend ...` when host `node_modules` is mounted in Docker volumes.

## Inputs

Collect (ask if missing):
- Requirement or bug description (screens/routes, reproduction, expected behavior).
- Type: **feature** or **bug fix**.
- Scope: **FE**, **BE**, or **full-stack** (infer from request; confirm if ambiguous).
- Slug: kebab-case, `<= 40` chars (e.g. `partner-venue-management`).

## Locations

- Unified feature report: `.reports/features/<slug>/report.md`
- Unified bug report: `.reports/bugs/<slug>/report.md`
- Acceptance criteria: `<report-dir>/acceptance-criteria.md`
- Repo task reports (required by repo conventions):
  - `sportsync-backend/reports/tasks/YYYY-MM-DD-<slug>.md` (when BE touched)
  - `sportsync-frontend/reports/tasks/YYYY-MM-DD-<slug>.md` (when FE touched)

## Step 0 - Branch

Before analysis/edits, work on an isolated branch from `develop` in each affected repository:

```powershell
git status --porcelain
git fetch origin develop
git checkout develop
git pull --ff-only origin develop
git checkout -b <feat|fix>/<scope>-<slug>
```

- Allowed branch types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`.
- Never commit, push, or merge directly to `develop` or `staging` without explicit user authorization.
- If the working tree is dirty, stop and ask the user how to handle uncommitted work (never silently stash/reset/discard).

## Step 1 - BA (Business Analysis)

Analyze the requirement, existing DB schema (`sportsync-backend/src/db/schema/`), existing APIs, and existing UI pages:
- Produce numbered testable ACs (`Given / When / Then`), scope, explicit non-goals, edge cases, and risks.
- **BE scope:** Define exact API contract, Zod validation, auth/RBAC (`requireAuth`, role checks, `requireTrustedOrigin`), CORS method compatibility (`GET, POST, PATCH, OPTIONS`), and whether existing DB tables suffice or an additive Drizzle migration is needed.
- **FE scope:** Map UI controls to real API fields; no invented endpoints or mock-as-truth data.
- Save ACs to `<report-dir>/acceptance-criteria.md`.
- Present ACs and blocking questions to the user; do not implement until agreed (unless the user explicitly authorized end-to-end execution).

## Step 2 - Implement

Implement following the approved ACs and repo skills:

- **BE (`sportsync-backend`):**
  - Maintain `routes -> controller -> service -> repository -> db` layering.
  - Keep Node (`src/server.ts`) and Cloudflare Worker (`src/worker.ts`) parity: no Node-only built-ins in shared app paths, NodeNext `.js` extensions on relative imports.
  - Keep Drizzle migrations strictly additive (no destructive `DROP`/`ALTER TYPE`); never run `npm run db:migrate` without explicit user authorization.
  - Add/update focused tests in `test/*.test.mjs` covering both Node and Worker entrypoints.
- **FE (`sportsync-frontend`):**
  - Reuse existing pages, routes, `AppHeader`, `Button`, and `src/lib/*-api.ts` conventions (`VITE_API_URL`, `credentials: "include"`).
  - Keep loading, empty, error/retry, and success states explicit.
  - Follow React 19 Rules of Hooks (avoid synchronous `setState` inside `useEffect` and impure calls during render).
- **Full-stack:** Align contract first; implement BE then FE.

## Step 3 - Review

Review all changed files against the ACs and security/quality checklist:
- **Correctness & ACs:** Every AC mapped to implementation; no invented fields or unhandled states.
- **Security:** Auth/RBAC enforced on backend, ownership checks on every resource mutation, `requireTrustedOrigin` on state-changing routes, no secrets in code/`.env.example`/logs/responses.
- **Compatibility:** CORS allowed methods respected, Worker bundle clean, non-destructive migration SQL, React 19 lint rules clean.
- Record findings grouped by severity (`Critical` / `High` / `Medium` / `Low`) with `file:line`. Resolve all `Critical` and `High` findings before finishing.

## Step 4 - Tests & Verification

Run all applicable checks and record actual outcomes (never claim a check passed without running it):

- **BE (`sportsync-backend`):**
  - `npm run lint` (`tsc --noEmit`)
  - `npm test` (`npm run build && node --test test/*.test.mjs`)
  - `npm run build`
  - `npx wrangler deploy --dry-run --env staging`
- **FE (`sportsync-frontend`):**
  - `npm run typecheck` (`tsc --noEmit`)
  - `npm run lint` (`eslint .`)
  - `npm run build` (`vite build`)
- If any check fails, fix the root cause in Step 2 and re-run.

## Step 5 - Report

Create `<report-dir>/report.md` using [report-template.md](./references/report-template.md) (append `-2`, `-3` if slug exists unless asked to overwrite), and create the repo-local task report(s) in `reports/tasks/YYYY-MM-DD-<slug>.md`.

Status rules:
- `Done` = all ACs satisfied + no unresolved Critical/High findings + all checks passed.
- `Partial` = some incomplete/non-critical findings or deferred items.
- `Blocked` = unresolved Critical/High finding or blocking open question.

## Step 6 - Summarize to User

Report concisely:
- Report path(s) and active branch(es).
- Overall status and AC completion (`done/total`).
- Review verdict and finding counts by severity.
- Verification command results.
- Required user actions (e.g. authorizing `db:migrate`, commit, merge, or push).

## Rules

- Run steps sequentially; do not skip BA, review, verification, or reporting.
- Do not invent data, endpoints, or business rules; surface gaps clearly.
- Never commit, push, merge, deploy, or run `db:migrate` without explicit user permission.
- Keep `.env` untracked/gitignored and `.env.example` free of real credentials.
