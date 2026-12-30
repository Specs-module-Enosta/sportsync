# Paid SOS posting — verification

## Changes
- `apps/backend/src/db/schema/admin/admin.ts`, `src/db/migrations/system/0012_sos_posting_fee.sql`, `src/db/migrations/meta/_journal.json`: additive admin-configurable fee, default 10,000 VND.
- `apps/backend/src/modules/admin/admin/{admin.schema.ts,admin.repository.ts}`, `src/modules/system/settings/settings.service.ts`: validate, save draft, apply and read the fee; 0 VND is allowed.
- `apps/backend/src/modules/player/player/{player.schema.ts,player.repository.ts,player.service.ts}`: compare the confirmed fee against the applied fee, serialize posting per room, and debit the captain's wallet in the same transaction as inserting the SOS request. No refund on close.
- `apps/frontend/src/lib/{admin-api.ts,player-api.ts}`, `src/pages/admin/AdminSystemSettings.tsx`, `src/pages/player/{PostUrgentPlayerRequest.tsx,PlayerTransactions.tsx}`: configure the fee, display and confirm it, guide insufficient balance to top-up, and label/filter the wallet debit as a payment.
- `apps/frontend/src/pages/public/ExploreTeams.tsx` and related public discovery changes: default to all upcoming open teams rather than only today.
- `apps/backend/test/{sos-posting,admin-operations,player-operations,users-profile-baseline-migration}.test.mjs`: fee validation, stale confirmation, no-charge failures, rollback, default/migration assertions.

## Verification
- Backend `docker compose exec -T backend npm run lint`: passed.
- Backend `docker compose exec -T backend npm test`: 216 total, 213 passed, 3 skipped, 0 failed. Three skipped tests require an isolated `TEST_DATABASE_URL`.
- Frontend `docker compose exec -T frontend npm run typecheck`, `npm run lint`, `npm run build`: passed.
- Worker `docker compose exec -T backend npx wrangler deploy --dry-run --env staging`: passed; no deployment.
- `git diff --check`: no whitespace errors (Windows LF/CRLF warnings only).
- After user authorization, `docker compose exec -T backend npm run db:migrate`: succeeded against the remote Neon database configured in the local Docker backend. Read-only verification confirmed `platform_settings.sos_posting_fee` exists, is NOT NULL with default 10000, its migration is recorded, and the currently applied fee is 10000.

## Review / deployment gate
- Migration was applied only to the Neon database configured for this local Docker backend. No live payment or end-to-end database posting test was run; other environments still require their own migration before deploying code that reads this column.
- Existing unrelated uncommitted work was preserved; nothing was committed, pushed, merged or deployed.
