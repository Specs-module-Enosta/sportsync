# WP-03 — Thanh toán trận, quyết toán & hoàn tiền

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Ví & Thanh toán](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `PLAYER` (thành viên/chủ đội), `ADMIN` (đối soát) |
| Lối vào UI | `/thanh-toan`, `/trang-thai/thanh-toan-*`, `/nguoi-choi/chi-tiet-doi-cua-toi`, `/nguoi-choi/trang-thai-hoan-tien` |
| API chính | `POST /matches/:id/payment-link`, `POST /matches/:id/payments/wallet`, `POST /matches/:id/settlement`, `GET /matches/:id/refunds`, `POST /payments/payos/webhook` |
| Dữ liệu | `match_payments`, `match_payment_webhooks`, `match_refunds`, `match_rooms`, `match_participants`, `wallets`, `wallet_transactions`, `match_audit_log`, `notifications` |
| Phụ thuộc ngoài | PayOS (thanh toán online); ví nội bộ (thanh toán/hoàn tiền) |

## 1. What

- Thu cọc (`DEPOSIT`) từ chủ đội khi mở trận và từ người tham gia khi giữ chỗ; thu phần quyết toán (`SETTLEMENT`) khi trận đã đủ người nhưng chưa đủ tiền sân. Thanh toán qua **PayOS** (link + webhook) hoặc **ví nội bộ**. `[VERIFIED]`
- Tự động đối chiếu số tiền đã thu với giá sân: đủ tiền → `CONFIRMED`; thiếu → `PENDING_SETTLEMENT` và phát yêu cầu quyết toán; hết hạn quyết toán/không đủ điều kiện → hủy & hoàn tiền. `[VERIFIED]`
- Hoàn tiền khi rút lui/hủy trận/chủ sân hủy/thanh toán muộn: tạo `match_refunds`, cộng tiền vào ví, ghi audit; admin đối soát refund ở [AD-02](../administration/ad-02-transactions-refund-reconciliation.md). `[VERIFIED]`
- Webhook PayOS dùng chung `/payments/payos/webhook`: ưu tiên xử lý `match_payments`, sau đó `wallet_topups`; idempotent theo `eventKey`, trường hợp bất thường gắn cờ `NEEDS_RECONCILIATION` và thông báo admin. `[VERIFIED]`

## 2. Why

- Chia nhỏ chi phí sân giữa chủ đội và người chơi một cách tự động, có cọc giữ chỗ và cơ chế chốt trận công bằng. `[VERIFIED]`
- Ghi nhận đầy đủ giao dịch/hoàn tiền để đối soát với ví và chủ sân. `[VERIFIED]`

## 3. Who

| Vai trò | Quyền |
| --- | --- |
| `PLAYER` | Tạo link/thanh toán bằng ví cho payment của chính mình (`DEPOSIT`/`SETTLEMENT`); xem refund của mình |
| Chủ đội | Xem toàn bộ refund của trận; thanh toán phần chủ đội; kích hoạt quyết toán |
| `ADMIN` | Xem refund toàn bộ; nhận thông báo đối soát; đánh dấu đối soát refund qua AD-02 (không di chuyển tiền) |
| `VENUE_OWNER` | Không dùng trực tiếp API payment trận; xử lý thu tiền thủ công ở [VO-06](../venue-owner/vo-06-owner-bookings.md) |
| PayOS | Gọi webhook công khai có chữ ký, miễn bảo trì |

Các route `/matches/:id/*` yêu cầu `requireAuth` + `requireTrustedOrigin`; service kiểm tra ownership/role. `[VERIFIED]`

## 4. When

- Khi chủ đội tạo trận (trả cọc mở trận) hoặc người chơi join (trả cọc giữ chỗ); khi trận chuyển `PENDING_SETTLEMENT` (thành viên trả phần còn lại); khi rút/hủy/thanh toán muộn (hoàn tiền); khi admin đối soát. `[VERIFIED]`

## 5. UX/Usage

- `/thanh-toan`: màn hình thanh toán sau khi tạo trận/join: hiển thị số tiền, thời hạn, chọn ví hoặc PayOS; kết quả chuyển sang trang trạng thái (`/trang-thai/thanh-toan-thanh-cong`, `/trang-thai/thanh-toan-cho-xac-nhan`, `/trang-thai/thanh-toan-that-bai` — các trang minh họa/trạng thái). `[VERIFIED]`
- `/nguoi-choi/chi-tiet-doi-cua-toi`: hiển thị trạng thái cọc/quyết toán của từng thành viên, nút thanh toán phần còn lại. `[VERIFIED]`
- `/nguoi-choi/trang-thai-hoan-tien`: danh sách refund của trận với trạng thái/đối soát. `[VERIFIED]`
- Không có màn hình nhập thẻ ngân hàng trong app; thanh toán PayOS diễn ra ở trang PayOS. `[VERIFIED]`

## 6. Business Rules

1. Mỗi khoản thu là một bản ghi `match_payments` gắn `match_room_id`, `user_id`, `participant_id`, `kind` (`DEPOSIT`/`SETTLEMENT`), `amount` (VND), `status` (`PENDING`/`PAID`/`CANCELLED`...), `order_code` (unique), `payment_link_id`, `hold_expires_at`. `[VERIFIED]`
2. `amount` của cọc chủ đội = `courtPrice - (maxPlayers - 1) * deposit` ([MT-01](../matches-teams/mt-01-match-creation.md)); cọc người chơi = `defaultDepositAmount` của môn; quyết toán = phần còn thiếu để đủ giá sân (chia theo logic `settle`/`remaining`). `[VERIFIED]`
3. Thanh toán bằng ví (`POST /matches/:id/payments/wallet`): chỉ `PLAYER` sở hữu payment; dùng `debitWallet` khóa ví, kiểm tra ACTIVE/đủ số dư, trừ tiền, ghi `wallet_transactions`; idempotent theo trạng thái payment (không trừ hai lần); gọi `applyPaidPayment`. `[VERIFIED]`
4. Thanh toán PayOS: `POST /matches/:id/payment-link` tạo/cập nhật link cho payment; khi PayOS xác nhận qua webhook hoặc fallback merchant sync, `recordPayment` khóa payment và áp dụng `applyPaidPayment` nếu hợp lệ. `[VERIFIED]`
5. `applyPaidPayment`: đánh dấu payment `PAID`, participant `HOLD → PAID`; nếu là payment chủ đội của trận `DRAFT` → mở trận `OPEN`; nếu payment đến muộn/trận đã hủy/người không còn giữ chỗ hợp lệ → tự động tạo refund thay vì giữ chỗ; sau đó kiểm tra điều kiện trận (`processRoom`) để chuyển `PENDING_SETTLEMENT`/`CONFIRMED` hoặc hủy nếu hết hạn. `[VERIFIED]`
6. Quyết toán (`POST /matches/:id/settlement`): khi trận đang `PENDING_SETTLEMENT` (đã đủ `minPlayers` nhưng thiếu tiền), hệ thống tạo/cập nhật yêu cầu `SETTLEMENT` cho các thành viên theo phần còn thiếu; thời hạn `settlementTimeoutMinutes` của môn; nếu thanh toán vượt quá phần cần, phần dư được hoàn/ghi nhận theo logic `applyPaidPayment` (settlement exact/excess). `[VERIFIED]`
7. Điều kiện chốt trận (`cutoffDecision`): booking (nếu có) phải `APPROVED`; số người `PAID >= minPlayers`; tổng tiền đã xác nhận `<= courtPrice`; nếu bằng → `CONFIRMED`, nhỏ hơn → `PENDING_SETTLEMENT`; nếu không đủ người/không được duyệt sân → hủy & hoàn tiền. `[VERIFIED]`
8. Webhook PayOS: xác thực chữ ký; tìm `match_payments` theo `order_code`; kiểm tra số tiền/currency/paymentLinkId/reference và trạng thái payment. Khớp + `PENDING` → `CREDIT` (áp dụng thanh toán); lệch hoặc payment không còn PENDING nhưng có dấu hiệu tiền về → `NEEDS_RECONCILIATION` (không tự xử lý, thông báo admin); còn lại `NOT_PENDING`. Ghi `match_payment_webhooks` với `eventKey` để chống lặp. `[VERIFIED]`
9. Hoàn tiền (`refundPayment`): với payment `PAID`, tạo `match_refunds` (trạng thái `COMPLETED` khi cộng ví thành công), cộng tiền vào ví người dùng + ghi `wallet_transactions`, cập nhật trạng thái payment/refund; không hoàn ra ngân hàng. Nếu không thể cộng ví/hoàn tất, refund có thể ở trạng thái cần đối soát (`reconciliation_status`). `[VERIFIED]`
10. Mọi thay đổi quan trọng của trận/payment ghi `match_audit_log` (hành động, actor, metadata); gửi notification theo sự kiện (mở trận, cọc thành công, cần quyết toán, hủy/hoàn tiền...). `[VERIFIED]`
11. Fallback sync: khi xem chi tiết trận/payment hoặc webhook không đến, service có thể gọi PayOS merchant API cho các payment `PENDING` phù hợp (theo `syncCandidatePayments`) và áp dụng cùng logic `recordPayment`. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Chủ đội tạo trận DRAFT"] --> B["payment DEPOSIT PENDING cho chủ đội"]
  B --> C{"Thanh toán: ví hoặc PayOS?"}
  C -- Ví --> D["debitWallet -> PAID"]
  C -- PayOS --> E["Webhook/sync -> recordPayment"]
  D --> F["applyPaidPayment: HOST PAID, trận OPEN"]
  E --> F
  F --> G["Người chơi join -> HOLD + payment DEPOSIT PENDING"]
  G --> H{"Trả cọc trong hạn?"}
  H -- Có --> I["HOLD -> PAID"]
  H -- Không --> J["Hết hạn -> EXPIRED, chỗ trống"]
  I --> K{"processRoom: đủ minPlayers?"}
  K -- Không, đến cutoff --> L["cancelLocked: hủy trận + hoàn tiền"]
  K -- Đủ người, thiếu tiền --> M["PENDING_SETTLEMENT + yêu cầu SETTLEMENT"]
  K -- Đủ tiền --> N["CONFIRMED"]
  M --> O{"Thanh toán SETTLEMENT trong hạn?"}
  O -- Đủ --> N
  O -- Hết hạn/thiếu --> L
  L --> P["Tạo match_refunds + cộng ví"]
  N --> Q["Sẵn sàng điểm danh/đánh giá/đối soát chủ sân"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/matches/matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts) | Route payment-link, payments/wallet, settlement, refunds, webhook | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.schema.ts](../../../../apps/backend/src/modules/player/matches/matches.schema.ts) | `walletPaymentSchema`, `webhookSchema` | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts) | Tạo link, thanh toán ví, quyết toán, xử lý webhook, sync | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts) | `applyPaidPayment`, `recordPayment`, `processRoom`, `payWithWallet`, `refundPayment`, `syncCandidatePayments` | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.policy.ts](../../../../apps/backend/src/modules/player/matches/matches.policy.ts) | `cutoffDecision` | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/payos.ts](../../../../apps/backend/src/modules/player/matches/payos.ts) | PayOS client + xác thực webhook | `[VERIFIED]` |
| [apps/backend/src/modules/player/wallets/wallets.repository.ts](../../../../apps/backend/src/modules/player/wallets/wallets.repository.ts) | `debitWallet`, cộng tiền/hoàn tiền, ghi transaction | `[VERIFIED]` |
| [apps/backend/src/db/schema/player/payments.ts](../../../../apps/backend/src/db/schema/player/payments.ts) | `match_payments`, `match_payment_webhooks`, `match_refunds`, `match_audit_log` | `[VERIFIED]` |
| [apps/frontend/src/pages/public/Payment.tsx](../../../../apps/frontend/src/pages/public/Payment.tsx), [apps/frontend/src/pages/player/TeamCaptainRefundStatus.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainRefundStatus.tsx), [apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx) | UI thanh toán/hoàn tiền | `[VERIFIED]` |
| [apps/frontend/src/lib/matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts) | Client payment/settlement/refunds | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `match_payments` | `id`, `match_room_id`, `user_id`, `participant_id`, `kind`, `amount`, `status`, `order_code`, `payment_link_id`, `checkout_url`, `hold_expires_at`, `paid_at`, `reference` | Khoản thu cọc/quyết toán |
| `match_payment_webhooks` | `payment_id`/`order_code`, `event_key` (unique), `payload`, `decision`, `processed_at` | Chống trùng webhook |
| `match_refunds` | `id`, `match_room_id`, `match_payment_id`, `user_id`, `amount`, `status`, `reason`, `reconciliation_status`, `reconciliation_note`, `reconciled_at`, `reconciled_by` | Hoàn tiền & đối soát |
| `match_participants` | `status` (`HOLD`/`PAID`/...), `hold_expires_at` | Trạng thái người chơi |
| `match_rooms` | `status`, `court_price`, `deposit_amount`, `min_players`, `max_players`, `cutoff_at` | Điều kiện chuyển trạng thái |
| `wallets` / `wallet_transactions` | `balance`, giao dịch | Trừ tiền/hoàn tiền |
| `match_audit_log` | `action`, `actor`, `metadata` | Vết kiểm toán |
| `notifications` | `type`, `target_url` | Thông báo người chơi/chủ sân/admin |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `POST /matches/:id/payment-link` | Auth + trusted origin (PLAYER) | `{ kind? }` → thông tin link PayOS | Tạo/refresh link; cần cấu hình PayOS |
| `POST /matches/:id/payments/wallet` | Auth + trusted origin (PLAYER) | `{ kind: DEPOSIT\|SETTLEMENT }` → `{ payment, ... }` | Idempotent; 400/403/409 |
| `POST /matches/:id/settlement` | Auth + trusted origin (chủ đội) | `{}` → danh sách yêu cầu quyết toán/link | Chỉ khi trận PENDING_SETTLEMENT hoặc theo service |
| `GET /matches/:id/refunds` | Auth | `{ refunds[] }` | Chủ đội/ADMIN thấy tất cả; thành viên thấy của mình |
| `POST /payments/payos/webhook` | Chữ ký PayOS; miễn bảo trì | Payload → `{ success, decision? }` | `CREDIT`/`NEEDS_RECONCILIATION`/`NOT_PENDING` |
| Nội bộ `applyPaidPayment`/`cancelLocked` | Gọi trong transaction | Cập nhật trận/participant/payment/refund/wallet | Không phải endpoint |

Tích hợp PayOS: tạo link thanh toán, lấy trạng thái payment (merchant API), xác thực webhook. Events/notifications: nhiều loại theo trạng thái (`PAYMENT_SUCCESS`, `SETTLEMENT_REQUIRED`, `MATCH_CONFIRMED`, `REFUND_*`, cảnh báo admin...). `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Thanh toán ví khi không đủ số dư → lỗi nghiệp vụ, payment giữ `PENDING`/không đổi trạng thái participant; người dùng cần nạp thêm. `[VERIFIED]`
- Thanh toán lại payment đã `PAID` → idempotent trả kết quả hiện tại, không trừ tiền lần 2. `[VERIFIED]`
- Thanh toán payment đã `CANCELLED`/hết hạn → không giữ chỗ; nếu tiền đã bị trừ/thanh toán thành công (ví dụ PayOS đến muộn) → tự hoàn tiền theo `applyPaidPayment`/`recordPayment`. `[VERIFIED]`
- Webhook lệch số tiền/currency/paymentLinkId/reference → `NEEDS_RECONCILIATION`, không tự cộng/giữ chỗ, thông báo admin. `[VERIFIED]`
- Webhook trùng lặp → `eventKey` unique, không xử lý lại; trả 200. `[VERIFIED]`
- Hai người thanh toán cùng lúc cho chỗ cuối: khóa trận/participant đảm bảo `maxPlayers`; người đến sau có thể được hoàn tiền nếu chỗ đã đầy. `[VERIFIED]` (cơ chế transaction) / `[NOT VERIFIED]` test tải cao
- Quyết toán khi trận không ở `PENDING_SETTLEMENT` → 409/400 theo service. `[VERIFIED]` (kiểm tra trạng thái)
- Payment vượt quá số tiền còn thiếu (excess): phần dư được hoàn/ghi nhận theo logic settlement exact/excess trong `applyPaidPayment`. `[VERIFIED]`
- Trận bị hủy khi còn payment `PENDING`: payment chuyển `CANCELLED`; nếu PayOS vẫn thu tiền sau đó → webhook xử lý muộn (hoàn tiền hoặc đối soát). `[VERIFIED]`
- Chủ sân hủy booking đã thu tiền mặt: chủ sân phải ghi nhận hoàn tiền thủ công (refund record), không tạo refund ví trừ khi hệ thống xử lý phần trận; xem VO-06. `[VERIFIED]`
- Admin chỉ đánh dấu đối soát refund, không thay đổi số dư ví hay trạng thái refund; refund vẫn có thể `COMPLETED` nhưng `reconciliationStatus = REQUESTED` để theo dõi. `[VERIFIED]`
- Ví người dùng bị khóa/không tồn tại khi hoàn tiền: `refundPayment` có thể không cộng được → refund rơi vào trạng thái cần đối soát hoặc lỗi; `[UNKNOWN]` chi tiết runtime. `[NOT VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [MT-01](../matches-teams/mt-01-match-creation.md), [MT-02](../matches-teams/mt-02-match-discovery-join-waitlist.md), [MT-04](../matches-teams/mt-04-withdraw-cancel-refund.md), [WP-01](./wp-01-wallet-ledger.md), [WP-02](./wp-02-payos-topup.md) (PayOS client/webhook), [NP-02](../notifications-platform/np-02-platform-settings-maintenance.md) (timeout, cutoff), [NP-01](../notifications-platform/np-01-notification-center-fcm.md).
- Đầu vào cho [PR-01](../partner-revenue/pr-01-reconciliation-statements.md) (chỉ booking MATCH CONFIRMED), [AD-01](../administration/ad-01-admin-overview-players-teams.md) (doanh thu hôm nay), [AD-02](../administration/ad-02-transactions-refund-reconciliation.md) (refund), [VO-06](../venue-owner/vo-06-owner-bookings.md) (thu tiền thủ công).
- Thay đổi công thức cọc/quyết toán/hoàn tiền ảnh hưởng toàn bộ số dư ví, đối soát và trải nghiệm người chơi; cần cập nhật test `matches.test.mjs`, tài liệu `match-payment.md`.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | Thanh toán, quyết toán, cutoff, hoàn tiền | Có trong bộ 24 test |
| [apps/backend/test/owner-booking-lifecycle.test.mjs](../../../../apps/backend/test/owner-booking-lifecycle.test.mjs) | Chủ sân hủy & hoàn tiền | Có trong bộ 24 test |
| [apps/backend/test/features-completion.test.mjs](../../../../apps/backend/test/features-completion.test.mjs) | Bổ sung (webhook/payment) | Có trong bộ 24 test |
| [apps/backend/test/guest-booking.test.mjs](../../../../apps/backend/test/guest-booking.test.mjs) | Service guest booking liên quan | Có trong bộ 24 test |
| Đọc mã repository/service/policy | Xác minh luồng payment, idempotency, refund | Đã làm |
| PayOS live/webhook thật trên staging | Chưa chạy trong đợt này | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Hoàn tiền chỉ vào ví nội bộ; không có payout/hoàn về nguồn PayOS hay ngân hàng. `[VERIFIED]`
- Trường hợp `NEEDS_RECONCILIATION` không có quy trình/API admin xử lý tự động (chỉ thông báo); cần can thiệp thủ công/DB. `[VERIFIED]`
- Không có hoá đơn/biên nhận tải về cho từng giao dịch; lịch sử xem qua ví/trận. `[VERIFIED]`
- Không có cơ chế chia tiền tự động cho nhiều chủ sân/đồng sở hữu; mỗi trận gắn một sân/cụm sân. `[VERIFIED]`
- `match_payment` có thể tồn tại ở trạng thái PENDING quá hạn nếu cron/worker không chạy (Node runtime không có cron); phụ thuộc Worker scheduled hoặc fallback sync. `[VERIFIED]`
- Mô tả tài liệu `apps/backend/docs/match-payment.md` có thể lệch một số chi tiết so với mã hiện tại (ví dụ hợp đồng đăng nhập cũ); cần đọc kèm ghi chú mâu thuẫn ở [ACC-01](../accounts-access/acc-01-authentication-sessions.md). `[VERIFIED]`

## 15. References

- Mã: [matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts), [matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts), [matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts), [matches.policy.ts](../../../../apps/backend/src/modules/player/matches/matches.policy.ts), [matches.schema.ts](../../../../apps/backend/src/modules/player/matches/matches.schema.ts), [payos.ts](../../../../apps/backend/src/modules/player/matches/payos.ts), [wallets.repository.ts](../../../../apps/backend/src/modules/player/wallets/wallets.repository.ts), [payments.ts](../../../../apps/backend/src/db/schema/player/payments.ts).
- UI: [Payment.tsx](../../../../apps/frontend/src/pages/public/Payment.tsx), [TeamCaptainRefundStatus.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainRefundStatus.tsx), [TeamCaptainWaitlistWithdrawals.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx), [matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts).
- Liên quan: [WP-01](./wp-01-wallet-ledger.md), [WP-02](./wp-02-payos-topup.md), [MT-01](../matches-teams/mt-01-match-creation.md), [MT-02](../matches-teams/mt-02-match-discovery-join-waitlist.md), [MT-04](../matches-teams/mt-04-withdraw-cancel-refund.md), [AD-02](../administration/ad-02-transactions-refund-reconciliation.md), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md).
- Tài liệu: [match-payment.md](../../../../apps/backend/docs/match-payment.md), [06-tich-hop-ben-ngoai.md](../../../technical/06-tich-hop-ben-ngoai.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Thanh toán trận qua ví/PayOS, idempotent theo payment & eventKey | `matches.repository.ts`, `wallets.repository.ts`, `payos.ts` | Verified | 2026-12-30 |
| `applyPaidPayment`: HOLD→PAID, DRAFT→OPEN, hoàn tiền muộn/hủy/không khớp | `matches.repository.ts` | Verified | 2026-12-30 |
| `cutoffDecision`: booking APPROVED, minPlayers, đủ tiền → CONFIRMED/PENDING_SETTLEMENT | `matches.policy.ts` | Verified | 2026-12-30 |
| Hoàn tiền chỉ vào ví nội bộ; không payout ngân hàng | `refundPayment` + schema ví, danh sách API | Verified | 2026-12-30 |
| Không có API admin xử lý NEEDS_RECONCILIATION | Danh sách 132 route | Verified | 2026-12-30 |
| PayOS live trên staging/production | Chưa chạy trong đợt này | Not Verified | 2026-12-30 |
