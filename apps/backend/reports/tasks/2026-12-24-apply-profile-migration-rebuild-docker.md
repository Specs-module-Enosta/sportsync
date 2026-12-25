# Profile migration request / Docker rebuild — 2026-12-24

> Superseded by the authorized migration described in `2026-12-24-fix-profile-internal-error.md`.

- Request: Apply profile migration to the database in this repository's `.env`, rebuild local Docker Compose.
- Branch/base: existing `feat/users-edit-player-profile` from local `develop` (`c0837dc`); no commit.
- Outcome: Read-only Neon preflight found `drizzle.__drizzle_migrations` has five entries, whereas this branch has four migration files before the new profile migration. The latest recorded hash does not match any migration file in this branch. The profile columns are absent. Migration **not applied** pending reconciliation of this unexpected history; no credentials printed.
- Files: this follow-up report only. Previous profile API and generated migration files remain unchanged.
- Checks: verified `.env` exists, Neon URL configured, migration metadata and profile column presence using read-only database queries; no write attempted.
- Follow-up: Identify the extra migration or confirm a matching development database branch before migration. Local Compose image build is tracked in the workspace-level follow-up report.
- Recheck after user updated `.env`: Node loads the URL from `.env` without an inherited override, yet the DB still reports the same five migration timestamps ending `1798100091681` and has none of the profile columns. Remains blocked; no write performed.
