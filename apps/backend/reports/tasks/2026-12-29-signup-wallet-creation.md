# Task Report: Create a personal wallet at sign-up (`signup-wallet-creation`)

- **Date:** 2026-12-29
- **Scope:** Backend
- **Branch:** `feat/wallet-payment`, base commit `082ee1a` (same commit as `feat/team-chat`)

## Request & Outcome

- **Request:** Every new account must get its wallet at sign-up, not on first use. ADMIN accounts must not have a wallet, and the seed must not create one for ADMIN.
- **Outcome:** Sign-up inserts the user and the `PERSONAL` wallet in one transaction. Existing non-admin users get a wallet through an additive backfill migration. The account seed skips wallet creation for `admin@sportsync.dev`.

## Changed Files

- `src/modules/auth/auth.repository.ts`: `createAccount` runs `db.transaction`. It inserts `users` (`onConflictDoNothing().returning()`), returns `undefined` when the email exists, and otherwise inserts `wallets` (`userId`, `walletType: "PERSONAL"`, `onConflictDoNothing` on `user_id`).
- `src/db/seeds/accounts.ts`: new `createWallet` flag per seed account. `admin@sportsync.dev` has `createWallet: false`, so the seed writes no wallet row for it.
- `src/db/migrations/0004_backfill_user_wallets.sql`: `INSERT INTO "wallets" ("user_id", "wallet_type") SELECT "id", 'PERSONAL' FROM "users" WHERE "role" <> 'ADMIN' ON CONFLICT ("user_id") DO NOTHING`. Additive, safe to rerun.
- `src/db/migrations/meta/0004_snapshot.json`, `meta/_journal.json`: journal entry `idx 4`; snapshot chain points to `0003_snapshot.json` (team chat).
- `test/app.test.mjs`: signup tests now mock `db.transaction`. New tests check the wallet insert, and that a duplicate email writes no wallet.
- `test/users-profile-baseline-migration.test.mjs`: journal has 5 entries and 5 snapshots; new test checks the backfill SQL.

## Unchanged On Purpose

- `src/modules/wallets/wallets.repository.ts` `ensureWallet` stays as a safety net for old accounts and retries.
- No frontend change. The wallet summary already reads the existing row.

## Verification

- `npm run lint` -> pass
- `npm test` (`npm run build && node --test test/*.test.mjs`) -> pass (170 tests, 0 failed)
- `npx wrangler deploy --dry-run --env staging` -> not run
- `npm run db:migrate` -> not run (needs user authorization)

## Open Items

- `npm run db:migrate` must run to apply `0004_backfill_user_wallets` for existing users.
- A database seeded before this change may already hold a wallet row for `admin@sportsync.dev`. The seed no longer creates one, but it does not delete it. To remove it: `DELETE FROM wallets WHERE user_id = (SELECT id FROM users WHERE email = 'admin@sportsync.dev');`
