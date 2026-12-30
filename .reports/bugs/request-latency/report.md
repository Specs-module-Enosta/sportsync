# Report: Backend request latency

- **Type:** Bug fix
- **Scope:** BE
- **Branch(es):** `fix/backend-request-latency` (base: `develop`)
- **Slug:** `request-latency`
- **Date:** `2026-12-30`
- **Status:** Done
- **Report path:** `.reports/bugs/request-latency/report.md`

## Summary

Ported the latency optimizations from the staging report to the current `develop` backend: new password hashes use PBKDF2 while legacy bcrypt accounts upgrade on successful login, maintenance settings are cached per Worker isolate and read through Neon HTTP, cron filters out rooms that are not due before opening a pool, FCM uses one pool per dispatch, and staging Worker bundles are minified. Existing API contracts and production Worker configuration are unchanged. Implementation and build checks pass; live P99 after deployment has not been measured.

## Acceptance Criteria

| # | Acceptance Criterion | Status | Notes |
|---|---|---|---|
| AC-1 | New/seeded password hashes use PBKDF2; successful bcrypt login verifies and conditionally upgrades the legacy hash. | Done | Added tests for PBKDF2 generation/verification, bcrypt compatibility, and legacy upgrade. |
| AC-2 | Maintenance settings use a 30-second isolate cache and Neon HTTP; admin apply/activate invalidates it. | Done | Middleware preserves fail-open behavior and logs lookup errors. |
| AC-3 | Cron selects due rooms only and avoids opening a pool when none are due. | Done | Added SQL selection regression test; no live database was contacted. |
| AC-4 | FCM dispatch uses one pool and preserves claim/retry/invalid-token handling. | Done | Reviewed all database operations remain inside the same dispatch callback. |
| AC-5 | Only staging enables Worker minification/name stripping. | Done | Wrangler staging dry-run passed; production config is unchanged. |
| AC-6 | Backend checks and Worker staging dry-run pass without migration/deployment. | Done | All listed checks passed; no migration or deployment was run. |

## Implementation Status

- **Overall:** Done
- **BE checks (`npm run lint`, `npm test`, `npm run build`, `wrangler --dry-run`):** Pass
- **FE checks (`npm run typecheck`, `npm run lint`, `npm run build`):** N/A (backend-only)
- **Unimplemented / partial ACs:** None
- **Deviations from plan:** No source/API/schema deviations. Post-deployment P99 measurement is a follow-up because no deployment was performed.

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| BE | M | `apps/backend/src/modules/auth/auth.constants.ts` | Replaced bcrypt cost with PBKDF2 iteration constant. |
| BE | M | `apps/backend/src/modules/auth/auth.password.ts` | Added PBKDF2 hashing, legacy lazy bcrypt verification, and rehash detection. |
| BE | M | `apps/backend/src/modules/auth/auth.repository.ts` | Added conditional password-hash upgrade. |
| BE | M | `apps/backend/src/modules/auth/auth.service.ts` | Use PBKDF2 for signup and upgrade legacy hashes after successful login. |
| BE | M | `apps/backend/src/db/seeds/accounts.ts` | Seed accounts with PBKDF2 hashes. |
| BE | M | `apps/backend/src/modules/settings/settings.service.ts` | Add Neon HTTP maintenance lookup cache and invalidation. |
| BE | M | `apps/backend/src/middlewares/maintenance.ts` | Use cached stateless lookup and log lookup errors. |
| BE | M | `apps/backend/src/modules/admin/admin.repository.ts` | Invalidate cache after applying or activating settings. |
| BE | M | `apps/backend/src/modules/matches/matches.repository.ts` | Add due-room SQL predicate and HTTP existence probe. |
| BE | M | `apps/backend/src/modules/matches/matches.service.ts` | Avoid opening a pool when no room needs processing. |
| BE | M | `apps/backend/src/modules/notifications/fcm.service.ts` | Reuse one database pool for each pending-notification dispatch. |
| BE | M | `apps/backend/wrangler.jsonc` | Enable minification/name stripping for staging only. |
| BE | M | `apps/backend/test/auth-password.test.mjs` | Cover PBKDF2 and legacy bcrypt login/hash upgrade. |
| BE | M | `apps/backend/test/matches.test.mjs` | Cover due-room cron selection conditions. |

## Review Results

- **Verdict:** Approve
- **AC satisfaction:** AC-1 through AC-6 Done

### Findings

**Critical**
- None.

**High**
- None.

**Medium**
- None.

**Low / Nitpicks**
- None.

## Testing Results

### Unit / Build / Bundle Checks

- `npm run lint` -> Pass (backend TypeScript check and frontend ESLint; root command).
- `npm test` -> Pass (backend build plus 146 tests; 146 passed, 0 failed, 0 skipped).
- `Push-Location apps/backend; npm run build` -> Pass.
- `npx wrangler deploy --dry-run --env staging` -> Pass; bundle 921.79 KiB, gzip 226.75 KiB.
- `git diff --check` -> Pass.

### API / Integration Checks

No staging API smoke test was run because this task did not deploy or contact a live environment.

## Open Items / Follow-ups

- After the branch is reviewed and deployed to staging through the normal workflow, collect a representative post-deploy request P99/CPU sample and compare it with the report baseline. The short staging window in the existing report is not enough to claim a measured 24-hour P99 reduction for this branch.
- No migration, merge, push, or deployment was performed.
