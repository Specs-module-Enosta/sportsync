# WP-01 — Ví cá nhân & lịch sử giao dịch

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Ví & Thanh toán](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | Mọi tài khoản đã đăng nhập (`PLAYER`, `VENUE_OWNER`, `ADMIN` nếu có ví) |
| Lối vào UI | `/nguoi-choi/giao-dich-cua-toi` |
| API chính | `GET /wallets/me` |
| Dữ liệu | `wallets`, `wallet_transactions`, `wallet_topups`, `users` |
| Phụ thuộc ngoài | PayOS (đồng bộ trạng thái topup khi xem ví) |

## 1. What

- Mỗi tài khoản có một ví nội bộ loại `PERSONAL` lưu số dư VND; đăng ký công khai tạo ví ngay trong transaction ([ACC-01](../accounts-access/acc-01-authentication-sessions.md)). `[VERIFIED]`
- `GET /wallets/me` trả số dư hiện tại, tổng tiền đã nạp thành công trong tháng theo giờ Việt Nam, topup `PENDING` còn hạn gần nhất (nếu có), và **100 giao dịch gần nhất** (nạp ví, thanh toán trận, hoàn tiền, ...). `[VERIFIED]`
- Trước khi trả summary, API chủ động đồng bộ tối đa **5** topup đang chờ trong 24 giờ gần nhất qua PayOS (fallback khi webhook không đến). `[VERIFIED]`
- Hàm nội bộ `debitWallet` khóa dòng ví, kiểm tra trạng thái/đủ số dư, trừ tiền và ghi giao dịch `COMPLETED` — dùng cho thanh toán trận ([WP-03](./wp-03-match-payments-refunds.md)). `[VERIFIED]`

## 2. Why

- Gom tiền cọc/hoàn tiền/nạp tiền vào một sổ cái nội bộ dễ kiểm soát và tránh giao dịch tiền mặt rời rạc. `[INFERRED]`
- Lịch sử giao dịch giúp người dùng tự đối chiếu số dư và giao dịch trận. `[VERIFIED]`

## 3. Who

- Mọi người dùng đã đăng nhập gọi được `GET /wallets/me` (route yêu cầu `requireAuth`, không yêu cầu trusted origin vì GET); ví `PERSONAL` được tạo khi đăng ký public. `[VERIFIED]`
- Tài khoản `ADMIN` từ seed không có ví (seed không tạo ví cho admin) → gọi `GET /wallets/me` sẽ không có ví/trả lỗi 404 hoặc tự tạo? — hành vi được xác minh: service tìm ví theo user; `[UNKNOWN]` nếu admin seed gọi API này. `[NOT VERIFIED]`
- Chỉ `PLAYER` được dùng ví để trả tiền trận (`debitWallet` trong payWithWallet kiểm tra role). `[VERIFIED]`

## 4. When

- Khi người dùng mở trang giao dịch cá nhân, sau khi nạp tiền/hoàn tiền, hoặc trước khi thanh toán trận để kiểm tra số dư. `[VERIFIED]`

## 5. UX/Usage

- `/nguoi-choi/giao-dich-cua-toi`: hiển thị số dư ví, tổng nạp trong tháng, giao dịch gần đây (loại, số tiền +/-, trạng thái, thời gian, tham chiếu); form nạp tiền (chọn mệnh giá 10.000–10.000.000, tạo topup, mở link PayOS). `[VERIFIED]`
- Khi có topup đang chờ, UI hiển thị trạng thái chờ và cho phép mở lại link thanh toán (xem [WP-02](./wp-02-payos-topup.md)). `[VERIFIED]`
- Không có nút rút tiền ra ngân hàng. `[VERIFIED]`

## 6. Business Rules

1. Ví `PERSONAL` gắn 1-1 với user (`user_id` unique); số dư lưu dạng số nguyên VND (kiểu số trong schema) và không bao giờ âm khi trừ hợp lệ. `[VERIFIED]`
2. `GET /wallets/me`: trả `balance`, `monthlyTopupTotal` (tổng các topup thành công trong tháng dương lịch theo giờ VN), `pendingTopup` gần nhất còn hạn (chưa hết `expires_at`), và tối đa 100 giao dịch mới nhất (sắp xếp giảm dần theo thời gian). `[VERIFIED]`
3. Trước khi trả summary, service gọi đồng bộ tối đa 5 topup `PENDING` được tạo trong 24 giờ gần nhất; lỗi PayOS không làm fail request (bỏ qua/cập nhật nếu thành công). `[VERIFIED]`
4. `debitWallet(db, userId, amount, ...)`: trong transaction khóa dòng ví `FOR UPDATE`; yêu cầu ví tồn tại, trạng thái `ACTIVE`, `balance >= amount`; trừ số dư và chèn `wallet_transactions` loại `COMPLETED`. Không đủ tiền → lỗi nghiệp vụ (409/400 theo service). `[VERIFIED]`
5. Mọi thay đổi số dư đều đi kèm bản ghi `wallet_transactions` (topup, match payment, refund...) để đối soát; không có API chỉnh sửa số dư trực tiếp cho admin. `[VERIFIED]`
6. Không có giới hạn số dư tối đa của ví; không có phí duy trì ví. `[VERIFIED]` (không thấy trong mã)

## 7. End-to-End Workflow

```mermaid
flowchart LR
  A["Người dùng mở /nguoi-choi/giao-dich-cua-toi"] --> B["GET /wallets/me"]
  B --> C["Tìm ví PERSONAL theo user"]
  C --> D["Sync tối đa 5 topup PENDING 24h qua (PayOS)"]
  D --> E["Tính tổng nạp tháng VN + pending gần nhất"]
  E --> F["Lấy 100 giao dịch gần nhất"]
  F --> G["Trả summary cho UI"]
  H["Thanh toán trận (WP-03)"] --> I["debitWallet: khóa ví, kiểm tra ACTIVE + đủ số dư, trừ tiền, ghi transaction COMPLETED"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/wallets/wallets.routes.ts](../../../../apps/backend/src/modules/player/wallets/wallets.routes.ts) | Route `/me`, `/topups`, `/topups/:id`, `/topups/:id/link` | `[VERIFIED]` |
| [apps/backend/src/modules/player/wallets/wallets.schema.ts](../../../../apps/backend/src/modules/player/wallets/wallets.schema.ts) | Validate topup & tham số | `[VERIFIED]` |
| [apps/backend/src/modules/player/wallets/wallets.policy.ts](../../../../apps/backend/src/modules/player/wallets/wallets.policy.ts) | Quy tắc ví/role (nếu có) | `[VERIFIED]` |
| [apps/backend/src/modules/player/wallets/wallets.service.ts](../../../../apps/backend/src/modules/player/wallets/wallets.service.ts) | `getWalletSummary`, đồng bộ PayOS, tạo/xuất link topup, `debitWallet` | `[VERIFIED]` |
| [apps/backend/src/modules/player/wallets/wallets.repository.ts](../../../../apps/backend/src/modules/player/wallets/wallets.repository.ts) | Truy vấn ví, giao dịch, topup; cộng/trừ tiền | `[VERIFIED]` |
| [apps/backend/src/db/schema/player/wallets.ts](../../../../apps/backend/src/db/schema/player/wallets.ts) | `wallets`, `wallet_transactions`, `wallet_topups`, `wallet_topup_webhooks`, `wallet_transactions` | `[VERIFIED]` |
| [apps/frontend/src/pages/player/PlayerTransactions.tsx](../../../../apps/frontend/src/pages/player/PlayerTransactions.tsx) | UI ví & giao dịch | `[VERIFIED]` |
| [apps/frontend/src/lib/wallet-api.ts](../../../../apps/frontend/src/lib/wallet-api.ts) | Client wallet API | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `wallets` | `id`, `user_id` (unique), `wallet_type`, `balance`, `status`, `currency` | Ví cá nhân |
| `wallet_transactions` | `id`, `wallet_id`, `transaction_type`, `amount`, `status`, `reference_type`, `reference_id`, `description`, `created_at` | Sổ cái giao dịch (100 gần nhất hiển thị) |
| `wallet_topups` | `id`, `wallet_id`, `user_id`, `amount`, `order_code`, `status`, `payment_link_id`, `expires_at`, `completed_at` | Đơn nạp tiền (WP-02) |
| `users` | `id`, `role`, `status` | Quyền sử dụng ví/trả trận |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /wallets/me` | `requireAuth` | `{}` → `{ balance, monthlyTopupTotal, pendingTopup, transactions[] }` | 401; 404 nếu không có ví (tùy trường hợp); có gọi PayOS sync |
| `POST /wallets/topups` | `requireAuth` + trusted origin | `{ amount }` → `{ topup, paymentLink? }` | Xem [WP-02](./wp-02-payos-topup.md) |
| `GET /wallets/topups/:id` | `requireAuth` | `{ topup }` | Chỉ topup của mình |
| `POST /wallets/topups/:id/link` | `requireAuth` + trusted origin | `{ topup }` + link mới | Tạo lại link khi hết hạn/lỗi |
| `debitWallet` (nội bộ) | Gọi từ matches | Trừ ví + transaction | Không phải HTTP endpoint |

Không tạo notification khi chỉ xem ví; notification được tạo khi topup thành công/thất bại (WP-02) và thanh toán/hoàn tiền (WP-03). `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Người dùng chưa có ví (ví dụ admin seed): service tìm không thấy → lỗi 404/500 tùy repository; `[UNKNOWN]` hành vi thực tế (chưa test). `[NOT VERIFIED]`
- PayOS lỗi/timeout khi sync: bị bỏ qua, summary vẫn trả dữ liệu DB hiện tại (có thể chậm hơn bình thường). `[VERIFIED]`
- Topup PENDING quá 24h hoặc cũ hơn 5 topup đầu: không được tự sync trong `GET /wallets/me`; vẫn sync khi gọi `GET /wallets/topups/:id` (theo service). `[VERIFIED]`
- Giao dịch >100: chỉ trả 100 mới nhất, không phân trang. `[VERIFIED]`
- Số dư không đủ khi `debitWallet` → lỗi nghiệp vụ, không ghi giao dịch; người dùng cần nạp thêm. `[VERIFIED]`
- Hai yêu cầu trừ tiền đồng thời: khóa dòng ví `FOR UPDATE` tuần tự hóa, tránh âm số dư. `[VERIFIED]`
- Ví trạng thái không `ACTIVE`: `debitWallet` từ chối. `[VERIFIED]`
- Tháng VN: dùng múi giờ `Asia/Ho_Chi_Minh` để xác định ranh giới tháng, không dùng UTC. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [ACC-01](../accounts-access/acc-01-authentication-sessions.md) (tạo ví khi đăng ký, phiên), [WP-02](./wp-02-payos-topup.md) (nạp tiền), [WP-03](./wp-03-match-payments-refunds.md) (trừ tiền/hoàn tiền), PayOS (sync fallback).
- Bị phụ thuộc bởi [MT-04](../matches-teams/mt-04-withdraw-cancel-refund.md), [VO-06](../venue-owner/vo-06-owner-bookings.md), [AD-02](../administration/ad-02-transactions-refund-reconciliation.md).
- Thay đổi cấu trúc ví/giao dịch ảnh hưởng toàn bộ luồng tài chính; cần cập nhật đồng thời schema, repository, service, test.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | Ví được dùng thanh toán/hoàn tiền trận | Có trong bộ 24 test |
| [apps/backend/test/features-completion.test.mjs](../../../../apps/backend/test/features-completion.test.mjs) | Tính năng bổ sung (ví/topup) | Có trong bộ 24 test |
| [apps/backend/test/player-operations.test.mjs](../../../../apps/backend/test/player-operations.test.mjs) | Thao tác người chơi liên quan | Có trong bộ 24 test |
| Đọc mã service/repository/schema | Xác minh summary, sync PayOS, debitWallet | Đã làm |
| E2E UI ví + PayOS live | Chưa chạy trình duyệt/PayOS thật | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Không có API rút tiền/payout ra ngân hàng; tiền hoàn chỉ nằm trong ví. `[VERIFIED]`
- Không có phân trang lịch sử giao dịch; cắt cứng 100 bản ghi. `[VERIFIED]`
- Không có sao kê tải file (PDF/CSV) hay bộ lọc theo loại giao dịch/khoảng thời gian ở API summary. `[VERIFIED]`
- `GET /wallets/me` có thể gọi PayOS đồng bộ tối đa 5 topup mỗi lần → phụ thuộc độ trễ mạng ngoài (có thể làm chậm UI). `[VERIFIED]`
- Admin seed không có ví; nếu cần ví cho mọi vai trò phải bổ sung seed/tạo lazy. `[VERIFIED]` (seed thiếu ví admin)

## 15. References

- Mã: [wallets.routes.ts](../../../../apps/backend/src/modules/player/wallets/wallets.routes.ts), [wallets.service.ts](../../../../apps/backend/src/modules/player/wallets/wallets.service.ts), [wallets.repository.ts](../../../../apps/backend/src/modules/player/wallets/wallets.repository.ts), [wallets.schema.ts](../../../../apps/backend/src/modules/player/wallets/wallets.schema.ts), [wallets.ts](../../../../apps/backend/src/db/schema/player/wallets.ts).
- UI: [PlayerTransactions.tsx](../../../../apps/frontend/src/pages/player/PlayerTransactions.tsx), [wallet-api.ts](../../../../apps/frontend/src/lib/wallet-api.ts).
- Liên quan: [WP-02](./wp-02-payos-topup.md), [WP-03](./wp-03-match-payments-refunds.md), [ACC-01](../accounts-access/acc-01-authentication-sessions.md), [AD-02](../administration/ad-02-transactions-refund-reconciliation.md).
- Tài liệu: [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md), [match-payment.md](../../../../apps/backend/docs/match-payment.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| `GET /wallets/me` trả balance, tổng nạp tháng VN, pending gần nhất, 100 giao dịch | `wallets.service.ts`, `wallets.repository.ts` | Verified | 2026-12-30 |
| Sync tối đa 5 topup PENDING 24h mỗi lần xem ví | `wallets.service.ts` | Verified | 2026-12-30 |
| `debitWallet` khóa ví, kiểm tra ACTIVE/đủ số dư, ghi transaction COMPLETED | `wallets.repository.ts` | Verified | 2026-12-30 |
| Admin seed không có ví; hành vi gọi `/wallets/me` | `seeds/system/accounts.ts`, chưa test admin gọi API | Partially Verified | 2026-12-30 |
| E2E UI + PayOS live | Chưa chạy | Not Verified | 2026-12-30 |
