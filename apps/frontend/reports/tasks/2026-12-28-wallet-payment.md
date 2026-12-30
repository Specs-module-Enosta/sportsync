# Task Report: Wallet payment UI on the payment page (`wallet-payment`)

- **Date:** 2026-12-28
- **Scope:** Frontend

## Request & Outcome

- **Request:** Let users pay match deposits and settlements with wallet balance.
- **Outcome:** Payment page shows wallet balance and a "Thanh toán bằng ví" button for pending deposits and settlements, plus wallet transaction labels. UI was not viewed in a browser.

## Changed Files

- `src/lib/matches-api.ts`: added `Payment.method` and `payWithWallet(id, kind)` calling `POST /matches/:id/payments/wallet`.
- `src/pages/public/Payment.tsx`: loads wallet balance via `getWallet`, shows balance and pay-by-wallet button for pending deposit and settlement, disables it when balance is insufficient, links to `/nguoi-choi/giao-dich-cua-toi` to top up, refreshes match and dispatches `wallet:updated` on success, shows `ví` when payment method is WALLET.
- `src/pages/player/PlayerTransactions.tsx`: labels for `DEPOSIT_PAYMENT` and `SETTLEMENT_PAYMENT`.

## Verification

- `npm run typecheck` -> pass
- `npm run lint` -> pass
- `npm run build` -> pass
- Browser review -> not done

## Review Notes

- Server errors are shown in the existing error banner; insufficient balance is blocked in the button before the request.
- The wallet balance effect reruns when the payment state refreshes (`revision`).
