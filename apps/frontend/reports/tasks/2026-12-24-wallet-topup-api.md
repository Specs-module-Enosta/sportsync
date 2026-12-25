# Wallet top-up UI API integration — 2026-12-24

- Request: connect the wallet top-up/payment page to backend APIs.
- Repository/branch: `Sportsync-frontend`, `feat/booking-match-payment-flow`, HEAD `a88193d`; uncommitted task changes, no commit/push/deploy.
- Changed files:
  - `src/lib/wallet-api.ts`: typed and runtime-validated `getWallet`, `createTopup`, `getTopup`, `retryTopupLink`; VND helpers; cookie credentials; `/api` base.
  - `src/pages/player/PlayerTransactions.tsx`: real balance/pending/monthly stats, amount presets/input validation, PayOS QR/link rendering with safe URL/image checks, create/retry/check actions, 5-second pending polling, expiry countdown, loading/error/empty states, history filters from real data.
  - `src/lib/qr-payload.ts`: detects valid EMVCo/VietQR payloads returned by PayOS in `qrCode` (prefix `000201`, printable ASCII, CRC16-CCITT check) via `isEmvcoQrPayload`/`hasRenderableQr`.
  - `src/ui/components/PaymentQr/PaymentQr.tsx`: renders server image URLs/data URLs as `<img>`, or draws a scannable QR locally from the PayOS EMVCo payload using `qrcode.react`.
  - `src/pages/player/PlayerTransactions.tsx` and `src/pages/public/Payment.tsx`: replaced raw payload text fallback with `PaymentQr` (both top-up and match payment/settlement QR).
  - `package.json` / `package-lock.json`: added `qrcode.react@^4.2.0` (rendered locally, no third-party QR image request).
  - `src/ui/components/WalletMenu/WalletMenu.tsx`: live wallet balance from `GET /wallets/me`; removed hardcoded balance.
- Checks: `npm run lint` passed; `npm run typecheck` passed; `npm run build` passed. Docker dev images rebuilt via `docker compose build` and started; frontend returns HTTP 200, backend healthy with all PayOS variables loaded. Through Vite proxy, `GET /api/wallets/me` without session returned `401 Authentication required` and backend readiness returned `200`.
- Follow-up: database migrations were later authorized and applied; authenticated `GET /wallets/me` smoke test returned HTTP 200. Authenticated browser E2E and PayOS sandbox payment were not run yet. No secrets read or printed.
- QR follow-up: PayOS `qrCode` is an EMVCo/VietQR payload string (e.g. `000201...6304E8B8`, bank MB 970422, amount 50,000 VND, content `SS3306712`), not an image URL; previously rendered as raw text. Added local QR rendering from the payload with `qrcode.react` and CRC validation; `npm run lint`, `npm run typecheck`, `npm run build` re-ran and passed; frontend container restarted and Vite served the updated `PaymentQr` module.
- UI copy cleanup: removed summary card captions "Ví cá nhân · Chỉ hiển thị theo dữ liệu máy chủ", "Không có mã nạp đang chờ" (pending caption now only shows while an active code exists), and "Chỉ tính giao dịch PayOS đã xác nhận" from `PlayerTransactions.tsx`. Frontend lint/typecheck/build passed.
- Payment-credit follow-up: `PlayerTransactions.tsx` notices now say PayOS confirmation (webhook or server-side reconciliation) rather than webhook-only. Backend now reconciles pending top-ups via authenticated PayOS merchant API on `GET /wallets/me` and `GET /wallets/topups/:id`; the user's paid 50,000 VND order (`15792989933747`) was credited once (wallet balance 50,000 VND, one TOPUP transaction). Frontend checks still valid; reload the transactions page to see the updated balance/history. No commit/push/deploy; no secrets printed.
