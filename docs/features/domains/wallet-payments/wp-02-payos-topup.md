# WP-02 — Nạp ví PayOS, webhook & đối soát dự phòng

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Ví & Thanh toán](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | Người dùng đã đăng nhập (nạp ví); `ADMIN` (nhận cảnh báo đối soát) |
| Lối vào UI | `/nguoi-choi/giao-dich-cua-toi` |
| API chính | `POST /wallets/topups`, `GET /wallets/topups/:id`, `POST /wallets/topups/:id/link`, `POST /payments/payos/webhook` |
| Dữ liệu | `wallet_topups`, `wallet_topup_webhooks`, `wallets`, `wallet_transactions`, `notifications`, `platform_settings` |
| Phụ thuộc ngoài | PayOS (tạo link, merchant API kiểm tra giao dịch, webhook) |

## 1. What

- Người dùng tạo lệnh nạp ví với số tiền 10.000–10.000.000 VND; hệ thống tạo bản ghi `wallet_topups` (`PENDING`) và gọi PayOS tạo link thanh toán (nếu cấu hình). `[VERIFIED]`
- PayOS gửi webhook về `POST /payments/payos/webhook` (miễn bảo trì, không cần cookie): hệ thống xác thực chữ ký, tìm topup theo `orderCode`, khóa dòng và quyết định `CREDIT` (cộng ví + giao dịch + thông báo), `NEEDS_RECONCILIATION` (lệch dữ liệu/đã xử lý → thông báo admin, không tự cộng) hoặc `NOT_PENDING` (bỏ qua). `[VERIFIED]`
- Khi người dùng xem chi tiết topup hoặc ví, hệ thống có thể **chủ động** gọi API merchant PayOS để đồng bộ trạng thái (fallback cho môi trường không nhận webhook, ví dụ local). `[VERIFIED]`
- Cho phép tạo lại link thanh toán cho topup chưa hoàn tất/hết hạn. `[VERIFIED]`

## 2. Why

- Nạp tiền qua cổng thanh toán quen thuộc (PayOS/QR ngân hàng) thay vì nhập tay; tự động cộng ví khi thanh toán thành công. `[INFERRED]`
- Cơ chế chống trùng/gắn cờ đối soát bảo vệ số dư khi webhook đến lặp, sai số tiền hoặc đến muộn. `[VERIFIED]`

## 3. Who

- Mọi người dùng đã đăng nhập (mọi vai trò) có thể tạo topup cho ví của mình; route `/wallets/topups*` yêu cầu `requireAuth` (mutation thêm `requireTrustedOrigin`). `[VERIFIED]`
- Webhook PayOS công khai theo chữ ký, không cần đăng nhập; được miễn trừ middleware bảo trì. `[VERIFIED]`

## 4. When

- Khi người dùng muốn nạp tiền vào ví để trả cọc/quyết toán trận hoặc giữ số dư; khi mở trang giao dịch/chi tiết topup để kiểm tra trạng thái; khi PayOS gọi webhook. `[VERIFIED]`

## 5. UX/Usage

- `/nguoi-choi/giao-dich-cua-toi`: nhập/chọn số tiền trong khoảng 10.000–10.000.000; bấm nạp → nhận link/QR PayOS (mở tab mới hoặc hiển thị); quay lại trang thấy topup đang chờ và có thể bấm kiểm tra/tạo lại link. `[VERIFIED]`
- Topup hết hạn sau `paymentTimeoutMinutes` của cấu hình nền tảng (mặc định 15 phút) — UI hiển thị trạng thái hết hạn và cho tạo lệnh mới. `[VERIFIED]`
- Khi giao dịch lệch cần đối soát, admin nhận thông báo trong ứng dụng; người dùng thấy topup chưa được cộng. `[VERIFIED]`

## 6. Business Rules

1. Số tiền topup: số nguyên VND từ **10.000** đến **10.000.000** mỗi lệnh; ngoài khoảng → 400. `[VERIFIED]`
2. Tạo topup: sinh `order_code` duy nhất, hết hạn sau `paymentTimeoutMinutes` (từ `platform_settings`, mặc định **15 phút**), mô tả chuyển khoản dạng `SS{orderCode % 10^7}` (theo PayOS service). `[VERIFIED]`
3. Tạo/xuất link PayOS cần cấu hình PayOS; nếu thiếu cấu hình, topup vẫn được tạo nhưng trả `paymentProviderUnavailable: true` (không có link), người dùng có thể thử lại khi dịch vụ sẵn sàng. `[VERIFIED]`
4. Webhook `POST /payments/payos/webhook`: xác thực chữ ký PayOS; dữ liệu gồm `orderCode`, `amount`, `currency`, `paymentLinkId`, `reference`, `code`, `success`. Tìm topup theo `orderCode`; nếu không phải topup (có thể là payment trận) xử lý ở luồng trận ([WP-03](./wp-03-match-payments-refunds.md)). `[VERIFIED]`
5. Quyết định xử lý topup:
   - `CREDIT`: topup đang `PENDING`, số tiền/currency/link/reference khớp, chưa xử lý → khóa dòng, cộng `wallets.balance`, tạo `wallet_transactions` (loại nạp tiền, trạng thái `COMPLETED`), cập nhật topup `PAID`/`COMPLETED`, tạo notification cho người dùng; ghi nhận event key `${topup.id}:${ref}` để chống lặp. `[VERIFIED]`
   - `NEEDS_RECONCILIATION`: lệch số tiền/currency/link, hoặc topup không còn `PENDING`/đã xử lý, hoặc dữ liệu bất thường → **không cộng tiền**, ghi nhận vào webhook record/trạng thái cần đối soát và tạo thông báo cho các admin. `[VERIFIED]`
   - `NOT_PENDING`: topup đã hoàn tất/hết hạn theo trường hợp không cần hành động → trả thành công cho PayOS mà không thay đổi số dư (idempotent). `[VERIFIED]`
6. Khóa dòng topup (`FOR UPDATE`) và khóa sự kiện (`eventKey`) đảm bảo hai webhook trùng không cộng tiền hai lần. `[VERIFIED]`
7. Fallback sync: khi gọi `GET /wallets/topups/:id` hoặc `GET /wallets/me`, hệ thống gọi PayOS merchant API kiểm tra trạng thái giao dịch cho topup `PENDING` còn phù hợp (ví: tối đa 5 topup 24h gần nhất) và áp dụng cùng quyết định `CREDIT`/`NEEDS_RECONCILIATION`/`NOT_PENDING`. **Client không bao giờ được tự khai báo đã thanh toán** — chỉ PayOS/webhook/sync mới cộng tiền. `[VERIFIED]`
8. `POST /wallets/topups/:id/link`: chỉ topup của chính người dùng và còn phù hợp để lấy link (PENDING/chưa hết hạn? — service kiểm tra); tạo lại link mới qua PayOS và lưu thông tin link. `[VERIFIED]` một phần
9. Topup quá hạn không tự động cộng tiền nếu webhook đến muộn: tùy trạng thái, có thể chuyển sang `NEEDS_RECONCILIATION`/thông báo admin thay vì tự cộng (theo quyết định webhook). `[VERIFIED]` nguyên tắc không tự động cộng khi không còn PENDING.

## 7. End-to-End Workflow

```mermaid
sequenceDiagram
  participant U as Người dùng
  participant FE as /nguoi-choi/giao-dich-cua-toi
  participant API as /wallets/topups
  participant PAY as PayOS
  participant DB as wallet_topups/wallets
  U->>FE: Nhập số tiền 10k..10M
  FE->>API: POST /wallets/topups
  API->>DB: Tạo topup PENDING + expires_at (paymentTimeoutMinutes)
  API->>PAY: Tạo link thanh toán (nếu cấu hình)
  PAY-->>API: checkoutUrl, paymentLinkId, ...
  API-->>FE: { topup, paymentLink } hoặc paymentProviderUnavailable
  U->>PAY: Thanh toán trên PayOS
  PAY->>API: POST /payments/payos/webhook
  API->>API: Xác thực chữ ký, tìm topup, khóa dòng
  alt Khớp & PENDING
    API->>DB: Cộng ví + transaction + topup PAID + notification
    API-->>PAY: 200 OK
  else Lệch / không PENDING
    API->>DB: Ghi nhận NEEDS_RECONCILIATION + notification admin
    API-->>PAY: 200 OK
  end
  U->>FE: Quay lại xem ví/topup
  FE->>API: GET /wallets/me hoặc GET /wallets/topups/:id
  API->>PAY: (fallback) Kiểm tra giao dịch merchant API
  API-->>FE: Trạng thái mới nhất
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/wallets/wallets.routes.ts](../../../../apps/backend/src/modules/player/wallets/wallets.routes.ts) | Route `/topups`, `/topups/:id`, `/topups/:id/link` | `[VERIFIED]` |
| [apps/backend/src/modules/player/wallets/wallets.schema.ts](../../../../apps/backend/src/modules/player/wallets/wallets.schema.ts) | Schema số tiền topup | `[VERIFIED]` |
| [apps/backend/src/modules/player/wallets/wallets.service.ts](../../../../apps/backend/src/modules/player/wallets/wallets.service.ts) | Tạo topup/link, sync PayOS, `recordTopupPayment` | `[VERIFIED]` |
| [apps/backend/src/modules/player/wallets/wallets.repository.ts](../../../../apps/backend/src/modules/player/wallets/wallets.repository.ts) | Transaction cộng ví, khóa topup, ghi webhook event, notification | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/payos.ts](../../../../apps/backend/src/modules/player/matches/payos.ts) | Client PayOS (tạo link, lấy payment request, xác thực webhook) | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts) | Route `POST /payments/payos/webhook` (paymentWebhookRoutes) | `[VERIFIED]` |
| [apps/backend/src/db/schema/player/wallets.ts](../../../../apps/backend/src/db/schema/player/wallets.ts) | `wallet_topups`, `wallet_topup_webhooks`, `wallet_transactions` | `[VERIFIED]` |
| [apps/frontend/src/pages/player/PlayerTransactions.tsx](../../../../apps/frontend/src/pages/player/PlayerTransactions.tsx), [wallet-api.ts](../../../../apps/frontend/src/lib/wallet-api.ts) | UI nạp tiền & client | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `wallet_topups` | `id`, `wallet_id`, `user_id`, `amount`, `order_code` (unique), `status`, `payment_link_id`, `checkout_url`, `expires_at`, `completed_at`, `reference` | Lệnh nạp tiền |
| `wallet_topup_webhooks` | `topup_id`/`order_code`, `event_key` unique, `payload`, `decision`, `processed_at` | Chống xử lý trùng webhook |
| `wallets` | `balance`, `status` | Cộng tiền khi CREDIT |
| `wallet_transactions` | `transaction_type`, `amount`, `status`, `reference_type/id` | Ghi nhận giao dịch nạp ví |
| `notifications` | `type`, `user_id`, `target_url` | Thông báo người dùng/admin |
| `platform_settings` | `payment_timeout_minutes` | Thời hạn link topup |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `POST /wallets/topups` | Auth + trusted origin | `{ amount }` → `{ topup, paymentLink?, paymentProviderUnavailable? }` | 400 ngoài 10k–10M; PayOS lỗi/thiếu cấu hình |
| `GET /wallets/topups/:id` | Auth | `{ topup }` | Chỉ chủ topup; có thể sync PayOS |
| `POST /wallets/topups/:id/link` | Auth + trusted origin | `{}` → `{ topup, paymentLink }` | Tạo lại link; 400/404/409 |
| `POST /payments/payos/webhook` | Chữ ký PayOS; miễn bảo trì | Payload webhook → `{ success: true, decision? }` | 400 chữ ký/payload sai; 200 idempotent |
| Tích hợp PayOS | Backend | Tạo payment link, lấy payment request, xác thực webhook | Biến môi trường `PAYOS_*` |
| Event `TOPUP_*`/notification | Tạo khi CREDIT/NEEDS_RECONCILIATION | Thông báo người dùng hoặc admin | Push FCM qua cron/dispatch |

## 11. Exceptions / Edge Cases

- Số tiền <10.000, >10.000.000, không nguyên, thiếu → 400. `[VERIFIED]`
- PayOS chưa cấu hình (`PAYOS_CLIENT_ID`/`API_KEY`/`CHECKSUM_KEY`...): tạo topup vẫn thành công nhưng `paymentProviderUnavailable = true`, không có link; sync bỏ qua. `[VERIFIED]`
- Webhook chữ ký sai/payload không hợp lệ → 400 (PayOS sẽ retry theo chính sách). `[VERIFIED]`
- Webhook đến trùng cùng `reference` cho cùng topup → event key `${topup.id}:${ref}` đã tồn tại → không cộng lần 2, trả 200. `[VERIFIED]`
- Webhook đến sau khi topup đã hết hạn/đã hủy: không tự cộng; tùy quyết định `NEEDS_RECONCILIATION`/`NOT_PENDING`, thông báo admin nếu cần xử lý thủ công. `[VERIFIED]`
- Lệch `amount`/`currency`/`paymentLinkId`/`reference` so với topup → `NEEDS_RECONCILIATION`, không cộng tiền, admin nhận thông báo. `[VERIFIED]`
- Hai webhook đồng thời cho cùng topup: khóa dòng topup + unique event key; một request CREDIT, request còn lại NOT_PENDING/không cộng. `[VERIFIED]`
- Người dùng khác truy cập topup của người khác qua `GET /wallets/topups/:id`/tạo lại link → 403/404. `[VERIFIED]` (kiểm tra chủ sở hữu)
- Fallback sync PayOS timeout: request vẫn trả dữ liệu DB, không lỗi 500 (lỗi bị bắt). `[VERIFIED]`
- Admin không có ví: nhận notification đối soát vẫn hoạt động vì notification gắn user admin (không cần ví). `[VERIFIED]`
- Webhook gửi cho payment trận (không phải orderCode topup): được xử lý ở nhánh `match_payments` trước; nếu không khớp cả hai có thể trả lỗi/not found — `[UNKNOWN]` hành vi orderCode lạ. `[NOT VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [WP-01](./wp-01-wallet-ledger.md) (ví, transaction), [NP-02](../notifications-platform/np-02-platform-settings-maintenance.md) (`paymentTimeoutMinutes`), [NP-01](../notifications-platform/np-01-notification-center-fcm.md), [OI-03](../operations-integrations/oi-03-external-integrations-cicd.md) (PayOS), [OI-01](../operations-integrations/oi-01-platform-runtime-guards-cron.md) (webhook miễn bảo trì).
- Bị phụ thuộc bởi [WP-03](./wp-03-match-payments-refunds.md) (dùng chung PayOS client/webhook), [WP-01](./wp-01-wallet-ledger.md) (sync hiển thị), [AD-02](../administration/ad-02-transactions-refund-reconciliation.md) (admin xử lý cảnh báo).
- Thay đổi định dạng `orderCode`/chữ ký PayOS ảnh hưởng cả nạp ví và thanh toán trận.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/features-completion.test.mjs](../../../../apps/backend/test/features-completion.test.mjs) | Nạp ví/webhook/đối soát (theo tên file) | Có trong bộ 24 test |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | PayOS/webhook dùng chung với payment trận | Có trong bộ 24 test |
| Đọc mã wallets service/repository + payos | Xác minh quyết định CREDIT/NEEDS_RECONCILIATION/NOT_PENDING | Đã làm |
| Webhook PayOS thật & merchant sync | Chưa chạy live trong đợt này | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Không có retry hàng đợi riêng cho webhook lỗi; phụ thuộc PayOS retry và fallback sync khi người dùng mở ví. `[VERIFIED]`
- Không có API admin xử lý thủ công topup `NEEDS_RECONCILIATION` để cộng/hoàn; admin chỉ nhận thông báo, cần thao tác DB/ngoài hệ thống. `[VERIFIED]` (không thấy endpoint trong 132 route)
- Không có hoàn trả nạp ví về ngân hàng; tiền đã vào ví chỉ dùng để trả trận/giữ số dư. `[VERIFIED]`
- Phụ thuộc hoàn toàn PayOS cho cổng thanh toán; chưa hỗ trợ phương thức khác (VNPay, Momo...). `[VERIFIED]`
- Mô tả chuyển khoản cắt `orderCode % 10^7` có thể trùng nếu số lượng lớn? — orderCode unique nhưng mô tả rút gọn 7 chữ số; `[INFERRED]` rủi ro nhầm lẫn thủ công khi đối soát tay.

## 15. References

- Mã: [wallets.routes.ts](../../../../apps/backend/src/modules/player/wallets/wallets.routes.ts), [wallets.service.ts](../../../../apps/backend/src/modules/player/wallets/wallets.service.ts), [wallets.repository.ts](../../../../apps/backend/src/modules/player/wallets/wallets.repository.ts), [wallets.schema.ts](../../../../apps/backend/src/modules/player/wallets/wallets.schema.ts), [payos.ts](../../../../apps/backend/src/modules/player/matches/payos.ts), [wallets.ts](../../../../apps/backend/src/db/schema/player/wallets.ts).
- UI: [PlayerTransactions.tsx](../../../../apps/frontend/src/pages/player/PlayerTransactions.tsx), [wallet-api.ts](../../../../apps/frontend/src/lib/wallet-api.ts).
- Liên quan: [WP-01](./wp-01-wallet-ledger.md), [WP-03](./wp-03-match-payments-refunds.md), [AD-02](../administration/ad-02-transactions-refund-reconciliation.md), [OI-03](../operations-integrations/oi-03-external-integrations-cicd.md).
- Tài liệu: [06-tich-hop-ben-ngoai.md](../../../technical/06-tich-hop-ben-ngoai.md), [match-payment.md](../../../../apps/backend/docs/match-payment.md), [08-kiem-thu-chat-luong-va-rui-ro.md](../../../technical/08-kiem-thu-chat-luong-va-rui-ro.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Giới hạn nạp 10.000–10.000.000 VND; timeout theo cấu hình/mặc định 15 phút | `wallets.schema.ts`, `wallets.service.ts`, `settings.service.ts` | Verified | 2026-12-30 |
| Webhook quyết định CREDIT / NEEDS_RECONCILIATION / NOT_PENDING và idempotent | `wallets.repository.ts`, `payos.ts` | Verified | 2026-12-30 |
| Fallback sync PayOS tối đa 5 topup 24h trong `/wallets/me` | `wallets.service.ts` | Verified | 2026-12-30 |
| Không có API admin xử lý topup cần đối soát | Danh sách 132 route | Verified | 2026-12-30 |
| Webhook/merchant API PayOS thật | Chưa chạy với credentials thật | Not Verified | 2026-12-30 |
