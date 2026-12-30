# Tổng quan miền: Doanh thu đối tác (`partner-revenue`)

## 1. Phạm vi

Đối soát doanh thu giữa nền tảng và chủ sân theo kỳ nửa tháng: sinh bảng kê bất biến (snapshot), chủ sân xem và xác nhận/khiếu nại, quản trị viên xử lý khiếu nại. **Không có chuyển tiền thực tế** trong miền này.

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| PR-01 | Kỳ đối soát & bảng kê nửa tháng | Implemented | [pr-01-reconciliation-statements.md](./pr-01-reconciliation-statements.md) |
| PR-02 | Xác nhận, khiếu nại & xử lý bảng kê | Implemented | [pr-02-statement-confirmation-dispute.md](./pr-02-statement-confirmation-dispute.md) |

## 3. Vai trò & quyền

- **Chủ sân (`VENUE_OWNER`)**: `GET /revenue/overview` (tổng quan + bảng kê 24 kỳ gần nhất, lazy sinh snapshot), `POST /revenue/statements/:id/confirm`, `POST /revenue/statements/:id/dispute`.
- **Quản trị viên (`ADMIN`)**: `GET /admin/revenue/statements`, `POST /admin/revenue/statements/:id/resolve` (chỉ định `CONFIRMED` hoặc `RETURNED`, lý do bắt buộc khi `RETURNED`).
- Cả hai nhóm route đều yêu cầu đăng nhập + đúng vai trò + trusted origin.

## 4. Quy tắc nghiệp vụ cốt lõi

- Kỳ: `YYYY-MM-H1` (ngày 1–15) / `YYYY-MM-H2` (ngày 16–cuối tháng), theo múi giờ Việt Nam; hóa đơn chỉ sinh khi `periodEnd <= now` (kỳ đã kết thúc).
- Phí dịch vụ: `SERVICE_FEE_RATE_BPS = 500` (5%); `serviceFee = round(courtRevenue * 500 / 10000)`, `reconciliationAmount = courtRevenue - serviceFee`.
- Chỉ tính lượt đặt `courtBookings.bookingType = MATCH` và `status = CONFIRMED`; không tính `DIRECT`/`GUEST` dù trạng thái CONFIRMED.
- Snapshot bất biến, khóa duy nhất `(venue_id, period_key)`; khiếu nại không sửa số liệu snapshot.
- Trạng thái: `PENDING_PARTNER_CONFIRMATION` → `DISPUTED` → `CONFIRMED` (hoặc `RETURNED` từ admin). Sau khi chủ sân xác nhận hoặc admin đã xử lý, không đổi lại qua API hiện có.
- Mọi thao tác quyết định ghi `admin_audit_log` (đối với admin) / thông báo cho đối tác; xác nhận không đồng nghĩa tiền đã được thanh toán (UI ghi rõ).

## 5. Phụ thuộc & khoảng trống

- Đọc `court_bookings`, `court_slots`, `courts`, `venues`, `match_rooms` (gián tiếp qua booking); ghi `reconciliation_statements`, `admin_audit_log`, `notifications`.
- Phụ thuộc: `VENUE_OWNER` sở hữu cụm sân; xóa cụm sân bị chặn nếu đã có bảng kê đối soát ([VO-02](../venue-owner/vo-02-venue-management.md)).
- Hạn chế: chưa có payout/đối soát ngân hàng; bảng kê chỉ sinh lazy khi gọi overview (không có cron snapshot); lịch sử trả tối đa 24 kỳ gần nhất; quản trị chỉ xử lý được bảng kê trạng thái `DISPUTED`; cụm sân `DIRECT` không tạo doanh thu đối soát.

## 6. Tài liệu liên quan

- [Mô hình dữ liệu](../../../technical/04-mo-hinh-du-lieu.md)
- [Tính năng theo vai trò](../../../technical/03-tinh-nang-theo-vai-tro.md)
- [Kiểm thử & rủi ro](../../../technical/08-kiem-thu-chat-luong-va-rui-ro.md)
