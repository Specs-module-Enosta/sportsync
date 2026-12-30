# Task report: Backend request latency

- **Request:** Apply the existing staging latency findings to the current backend branch.
- **Outcome:** Implemented password-hash, maintenance lookup, cron, FCM, and staging bundle optimizations.
- **Branch/base:** `fix/backend-request-latency` from `develop`.
- **API/schema:** No contract changes and no database migration.

## Changed files

- Auth: `src/modules/auth/auth.constants.ts`, `auth.password.ts`, `auth.repository.ts`, `auth.service.ts`, and `src/db/seeds/accounts.ts`.
- Maintenance cache: `src/modules/settings/settings.service.ts`, `src/middlewares/maintenance.ts`, and `src/modules/admin/admin.repository.ts`.
- Scheduled work: `src/modules/matches/matches.repository.ts`, `src/modules/matches/matches.service.ts`, and `src/modules/notifications/fcm.service.ts`.
- Staging bundle config: `wrangler.jsonc`.
- Tests: `test/auth-password.test.mjs` and `test/matches.test.mjs`.

## Checks

- `npm run lint` -> Pass (backend TypeScript check and frontend ESLint).
- `npm test` -> Pass (build and 146 backend tests; 0 failures).
- `npm run build` -> Pass.
- `npx wrangler deploy --dry-run --env staging` -> Pass; bundle 921.79 KiB / gzip 226.75 KiB.
- `git diff --check` -> Pass.

## Review notes and limitations

- Existing bcrypt hashes remain usable and upgrade after a valid login; API/session behavior is unchanged.
- Maintenance cache is isolate-local with a maximum 30-second TTL and immediate invalidation from settings apply/activate operations.
- Cron filtering was tested against generated SQL conditions; no live database or staging smoke test was run.
- No deploy, migration, merge, or push was performed. Measure P99 after staging deployment before reporting a production-level latency reduction.
- The provided staging latency report remains untouched and untracked.
