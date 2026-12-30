# Task Report: Wallet payment for match deposits and settlements (`wallet-payment`)

- **Date:** 2026-12-28
- **Scope:** Backend

## Request & Outcome

- **Request:** Allow users to spend their wallet balance on system services that need payment, and give the seeded player account a large balance.
- **Outcome:** Added wallet payment for match `DEPOSIT` and `SETTLEMENT`, migration `0001_wallet_payment.sql`, and a 10,000,000 VND seed balance for `player@sportsync.dev`.

## Changed Files

- `src/db/schema/payments.ts`: `match_payments.method` (`PAYOS` default, `WALLET` for wallet payments).
- `src/db/schema/wallets.ts`: `to_wallet_id` nullable (debit rows have no destination wallet), new `match_payment_id` reference.
- `src/db/migrations/0001_wallet_payment.sql`, `meta/0001_snapshot.json`, `meta/_journal.json`: additive migration; not applied to any database.
- `src/modules/wallets/wallets.repository.ts`: `debitWallet` locks the wallet row, checks `ACTIVE` and balance, subtracts balance, and inserts a completed DEBIT transaction. Throws 409 `Insufficient wallet balance`.
- `src/modules/matches/matches.repository.ts`: extracted `applyPaidPayment` shared by PayOS webhook and wallet path; added `payWithWallet` with room row lock, idempotent already-paid return, expiry checks before debit, and shared confirmation logic. Refund transactions now also store `match_payment_id`.
- `src/modules/matches/matches.schema.ts` / `.service.ts` / `.controller.ts` / `.routes.ts`: `POST /matches/:id/payments/wallet` with `{kind:"DEPOSIT"|"SETTLEMENT"}`, `PLAYER` role, auth and trusted-origin middleware.
- `src/db/seeds/accounts.ts`: seeded player wallet balance is 10,000,000 VND and is restored when the seed runs; other seed wallets keep their balance.
- `docs/match-payment.md`: documented endpoint, wallet payment rules, and seed balance.
- `test/matches.test.mjs`, `test/users-profile-baseline-migration.test.mjs`: tests for schema, auth, deposit success, insufficient balance, idempotency, settlement, migration files/journal.

## Verification

- `npm run lint` -> pass
- `npm run build` -> pass
- `npm test` -> pass (153 tests, 0 failed)
- `npx wrangler deploy --dry-run --env staging` -> not run
- `npm run db:migrate` -> not run (requires user authorization)

## Review Notes

- Lock order is match room -> wallet, same as refunds; PayOS webhooks serialize on the same room lock.
- A late PayOS webhook for a wallet-paid payment goes to `NEEDS_RECONCILIATION` and never credits twice.
- Wallet-paid refunds still credit the wallet through the existing `REFUND` path.
- Seed restores the player balance on each seed run; this is intentional for the demo account.
