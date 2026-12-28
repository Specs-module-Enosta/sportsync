# Report: Wallet balance payment for match deposits and settlements

- **Type:** Feature
- **Scope:** Full-stack
- **Branch(es):** current working tree on `feat/schedule-court-booking-management` (base: `develop`); no commit or branch switch made
- **Slug:** `wallet-payment`
- **Date:** 2026-12-28
- **Status:** Done
- **Report path:** `.reports/features/wallet-payment/report.md`

## Summary

Users can now pay match deposits and host settlements from their personal wallet balance instead of PayOS QR/link. The backend adds `POST /matches/:id/payments/wallet`, debits the wallet in the same transaction as the payment confirmation, reuses the shared PayOS confirmation logic, and records wallet transactions with a payment reference. The payment page shows the wallet balance and a "Thanh toán bằng ví" button. The seeded player account now starts with 10,000,000 VND.

## Acceptance Criteria

| # | Acceptance Criterion | Status | Notes |
|---|---|---|---|
| AC-1 | Given a pending deposit and enough wallet balance, when the player pays by wallet, then the balance is debited once and the seat is `PAID` (host draft opens) | Done | Covered by unit test with mocked transaction |
| AC-2 | Given insufficient balance, when the player pays by wallet, then 409 is returned and nothing changes | Done | Tested |
| AC-3 | Given an already paid payment, when the player pays again, then no second debit happens | Done | Tested |
| AC-4 | Given a pending settlement and enough balance, when the host pays by wallet, then the room is `CONFIRMED` when the court price is covered | Done | Tested |
| AC-5 | Wallet transactions and `match_payments.method` record the wallet payment; refunds still credit the wallet | Done | `from_wallet_id`, `match_payment_id`, `method = 'WALLET'` |
| AC-6 | Payment page offers wallet payment with balance display and disables it when balance is insufficient | Done | Not viewed in browser |
| AC-7 | Seed player account has a large balance | Done | 10,000,000 VND, restored on each seed run |

## Implementation Status

- **Overall:** Done
- **BE checks:** `npm run lint` pass, `npm test` pass (153/153), `npm run build` pass; `wrangler --dry-run` not run
- **FE checks:** `npm run typecheck` pass, `npm run lint` pass, `npm run build` pass
- **Unimplemented / partial ACs:** none
- **Deviations from plan:** settlement with no existing pending payment creates one inside the wallet payment transaction; UI was not visually reviewed

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| BE | M | `apps/backend/src/db/schema/payments.ts` | Add `match_payments.method` |
| BE | M | `apps/backend/src/db/schema/wallets.ts` | Nullable `to_wallet_id`, add `match_payment_id` |
| BE | A | `apps/backend/src/db/migrations/0001_wallet_payment.sql` (+ meta) | Additive migration |
| BE | M | `apps/backend/src/modules/wallets/wallets.repository.ts` | Add `debitWallet` with row lock and balance check |
| BE | M | `apps/backend/src/modules/matches/matches.repository.ts` | Extract `applyPaidPayment`, add `payWithWallet` |
| BE | M | `matches.schema.ts`, `matches.service.ts`, `matches.controller.ts`, `matches.routes.ts` | New wallet payment endpoint |
| BE | M | `apps/backend/src/db/seeds/accounts.ts` | Seed player balance 10,000,000 VND |
| BE | M | `apps/backend/docs/match-payment.md` | Document wallet payments and seed balance |
| BE | M | `test/matches.test.mjs`, `test/users-profile-baseline-migration.test.mjs` | New tests and migration expectations |
| FE | M | `apps/frontend/src/lib/matches-api.ts` | `payWithWallet`, `Payment.method` |
| FE | M | `apps/frontend/src/pages/public/Payment.tsx` | Wallet balance and pay button for deposit and settlement |
| FE | M | `apps/frontend/src/pages/player/PlayerTransactions.tsx` | Labels for wallet payment transactions |

## Review Results

- **Verdict:** Approve
- **Findings:** no Critical/High findings. Low: the wallet button UI was not viewed in a browser; migration was not applied to any database.

## Testing Results

- Backend: `npm run lint` pass; `npm test` pass (153 tests); `npm run build` pass.
- Frontend: `npm run typecheck`, `npm run lint`, `npm run build` pass.
- Not verified: real database transaction run, real PayOS webhook after wallet payment, browser UI.

## Required User Actions

- Review and apply `0001_wallet_payment.sql` to the target database (not run).
- Optionally run `npm run db:seed:accounts` on the target to set the player seed balance.
