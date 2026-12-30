# Tổng quan miền: Ví & Thanh toán (`wallet-payments`)

## 1. Phạm vi

Ví nội bộ (VND) của người dùng, nạp tiền qua PayOS, ghi nhận giao dịch, thanh toán cọc/quyết toán trận đấu qua PayOS hoặc ví, và hoàn tiền vào ví. Đây là miền tài chính cốt lõi; mọi số dư/hoàn tiền chỉ nằm trong ví nội bộ, không có payout ra ngân hàng.

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| WP-01 | Ví cá nhân & lịch sử giao dịch | Implemented | [wp-01-wallet-ledger.md](./wp-01-wallet-ledger.md) |
| WP-02 | Nạp ví PayOS, webhook & đối soát dự phòng | Implemented | [wp-02-payos-topup.md](./wp-02-payos-topup.md) |
| WP-03 | Thanh toán trận, quyết toán & hoàn tiền | Implemented | [wp-03-match-payments-refunds.md](./wp-03-match-payments-refunds.md) |

## 3. Vai trò & quyền

- Mọi tài khoản đăng ký đều có ví `PERSONAL` (trừ seed ADMIN không tạo ví — xem [OI-02](../operations-integrations/oi-02-database-migrations-seeds.md)); `GET /wallets/me` và nạp ví dùng được cho mọi vai trò đã đăng nhập.
- Thanh toán trận bằng ví/PayOS và tạo yêu cầu rút lui chỉ dành cho `PLAYER`.
- Quản trị viên xem giao dịch/hoàn tiền và đánh dấu đối soát tại [AD-02](../administration/ad-02-transactions-refund-reconciliation.md).

## 4. Quy tắc tài chính nổi bật

- Tiền lưu dạng số nguyên VND (một số cột `numeric(12,2)`/string trong DB); thao tác ghi khóa dòng (`FOR UPDATE`) để tránh race.
- Nạp ví: 10.000–10.000.000 VND/lượt; link hết hạn sau `paymentTimeoutMinutes` (cấu hình nền tảng) hoặc mặc định 15 phút; mô tả chuyển khoản `SS{orderCode % 10^7}`.
- Webhook PayOS dùng chung `/payments/payos/webhook`: thử `match_payments` trước, nếu không tìm thấy thì thử `wallet_topups`; khóa dòng + khóa sự kiện (`eventKey`) đảm bảo idempotent; trường hợp lệch số tiền/currency/link/reference hoặc giao dịch đã tất toán → `NEEDS_RECONCILIATION` và thông báo admin, **không tự cộng tiền**.
- Có cơ chế đối soát chủ động (fallback) gọi API merchant PayOS khi xem ví/chi tiết trận/nạp tiền để xử lý môi trường local không nhận webhook; client không bao giờ cung cấp trạng thái đã trả tiền.
- Hoàn tiền trận: ghi `match_refunds` và cộng lại ví (nếu đủ điều kiện), không hoàn ra ngân hàng; trạng thái hoàn tiền có thể `COMPLETED` hoặc cần đối soát (`reconciliationStatus = REQUESTED`).

## 5. Phụ thuộc & khoảng trống

- Phụ thuộc ngoài: PayOS (tạo link, kiểm tra trạng thái, webhook). Thiếu cấu hình PayOS: tạo topup vẫn được nhưng trả `paymentProviderUnavailable: true` và có thể thử lại link sau.
- Bảng: `wallets`, `wallet_transactions`, `wallet_topups`, `wallet_topup_webhooks`, `match_payments`, `match_payment_webhooks`, `match_refunds`, `match_audit_log`.
- Hạn chế: không có rút tiền ra ngân hàng; không có hoàn tiền PayOS tự động ra nguồn (chỉ ví nội bộ); đối soát thủ công bởi admin không làm thay đổi trạng thái tiền; lịch sử ví giới hạn 100 giao dịch gần nhất, không phân trang; `GET /wallets/me` có thể gọi tối đa 5 lần sync PayOS mỗi request nên phụ thuộc độ trễ mạng ngoài.

## 6. Tài liệu liên quan

- [Tài liệu thanh toán trận](../../../../apps/backend/docs/match-payment.md)
- [Tích hợp bên ngoài](../../../technical/06-tich-hop-ben-ngoai.md)
- [Kiểm thử & rủi ro](../../../technical/08-kiem-thu-chat-luong-va-rui-ro.md)
