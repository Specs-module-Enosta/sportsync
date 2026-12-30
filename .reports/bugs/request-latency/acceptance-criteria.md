# Acceptance criteria: backend request latency

## Scope

Apply the latency improvements described in `.ai-team/reports/2026-12-30-staging-p99-reduction.md` to the backend on `develop`, where those changes are not present. No API contract or database schema changes; do not merge, push, deploy, or run migrations.

## Acceptance criteria

1. **Password hashing:** New signups and seeded accounts use WebCrypto PBKDF2-SHA256 with 100,000 iterations. Existing bcrypt hashes remain valid; after a successful legacy login, the stored hash is upgraded with a conditional update without invalidating the current session.
2. **Maintenance lookup:** Request middleware uses an isolate-local 30-second cache and Neon HTTP reads rather than creating a database pool per request. Admin apply/activate operations invalidate that cache. Lookup errors remain fail-open and are logged.
3. **Due-room cron:** The scheduled room job queries only rooms with an expired hold or an actionable deadline/reminder, and avoids opening a pool when no room is due. Existing processing and error isolation remain intact.
4. **FCM dispatch:** One dispatch run uses one database pool for reads/writes while preserving notification claiming, retry, and invalid-token behavior.
5. **Staging bundle:** Minification and name stripping are enabled for staging only; production configuration remains unchanged.
6. **Verification:** Focused regression tests plus backend lint, test, build, and Worker staging dry-run pass; no database migration or deployment is performed.

## Non-goals

- Changing request/response contracts, authentication/session semantics, or room lifecycle rules.
- Changing production Worker configuration or deploying either environment.
- Adding schema migrations or modifying stored records outside the lazy password-hash upgrade.
