# Fix local Internal server error — 2026-12-24

- Request/outcome: With explicit user permission, applied additive `0004_loose_titania.sql` to the DB loaded from `.env`. Postflight confirmed all three profile columns and matching timestamp/hash for the newly applied migration. The former missing-column 500 during sign-in is no longer reproduced by an unknown-account sign-in (returns 401).
- Branch/base: existing `feat/users-edit-player-profile` from local `develop` (`c0837dc`). No code edits, commits, push or deployment; changed file is this report.
- Checks: `npm run db:migrate` succeeded; read-only postflight verified schema and migration record; local Compose backend restarted healthy; proxy health 200, anonymous profile 401, nonexistent-account sign-in 401.
- Limitations: Existing database records for older `0001–0003` have hashes different from local migration files, and an earlier extra migration record remains. No authenticated edit or production DB testing was performed. Reconcile migration history before future schema changes.
