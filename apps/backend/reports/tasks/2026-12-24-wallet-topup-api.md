# Wallet top-up API — 2026-12-24

- Request: add backend API for the wallet top-up payment UI.
- Repository/branch: `Sportsync-backend`, `feat/booking-match-payment-flow`, HEAD `3ea9a5e`; uncommitted task changes, no commit/push/deploy.
- Changed files:
  - `src/db/schema/wallets.ts`, `src/db/schema/index.ts`: `wallet_topups`, `wallet_topup_webhooks` + relations.
  - `src/modules/wallets/*`: policy, schema, repository, service, controller, routes for `/wallets/me`, `/wallets/topups`, `/wallets/topups/:id`, `/wallets/topups/:id/link`.
  - `src/app.ts`: mounted wallet routes.
  - `src/modules/matches/matches.service.ts`: webhook fallback for top-up orders.
  - `src/db/migrations/0003_solid_speedball.sql`, `meta/0003_snapshot.json`, `meta/_journal.json`: generated and reviewed.
  - `src/modules/matches/payos.ts`: added `getPaymentRequest` (authenticated merchant API lookup/parse of payment status).
  - `src/modules/wallets/wallets.service.ts`, `wallets.repository.ts`, `wallets.policy.ts`: recent pending top-ups are reconciled server-side via PayOS API and passed through the same idempotent `recordTopupPayment` path; `evaluateTopupPayment` also checks `amountPaid`.
  - `test/matches.test.mjs`: amount validation, payment evaluation, PayOS lookup paid/pending/malformed cases (34 tests), protected wallet routes for Node and Worker.
  - `docs/match-payment.md`: wallet/top-up API, webhook rules, and server-side reconciliation fallback.
- Behavior: authenticated users create integer VND top-ups 10,000–10,000,000 with 15-minute PayOS links; the signed webhook is primary and a server-side PayOS merchant-API lookup (`GET /v2/payment-requests/{orderCode}`) reconciles recent pending top-ups triggered by `/wallets/me` or `/wallets/topups/:id`. Only PayOS-confirmed `PAID` with matching orderCode, amount & amountPaid, paymentLinkId, and transaction reference is credited in a transaction with idempotency; mismatches/already settled orders go to `NEEDS_RECONCILIATION` and notify admins; provider outage keeps pending top-up retryable. The client never supplies paid status/amount/reference.
- Checks: `npm run lint` passed; `npm test` 34/34 passed; `npx wrangler deploy --dry-run --env staging` passed earlier before reconciliation change; wallet API smoke test and migration verification passed. `sports` still has 0 rows (seed not run).
- Incident fix: PayOS report showed order `15792989933747` (50,000 VND top-up for user `levanhuy06042003@gmail.com`) was `PAID`/`amountPaid=50000` while DB stayed `PENDING` and `wallet_topup_webhooks` was empty because PayOS cannot reach localhost webhook. After adding authenticated reconciliation, the order was credited once through the same transaction path: `wallet_topups.status=PAID`, `wallet_topups.paid_at` set, `wallet_topup_webhooks` `PROCESSED` with `event_key=<topupId>:FT26358592498504`, `wallets.balance=50000.00` (`PERSONAL`), one `TOPUP`/`COMPLETED` `wallet_transactions` row, and one `TOPUP` notification. Repeat wallet summary returned the same 50,000 balance and one transaction (no double credit).
- Not done: sports seed, public HTTPS PayOS webhook registration/delivery, authenticated browser E2E. Other two pending top-ups (`170150290088641`, `175966273306712`) remain unpaid per PayOS (`PENDING`, `amountPaid=0`).
