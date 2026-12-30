# Tổng quan miền: Quản trị hệ thống (`administration`)

## 1. Phạm vi

Bàn làm việc của `ADMIN`: tổng quan vận hành, khóa/mở khóa người chơi, ẩn/khôi phục đội, xem giao dịch & đối soát hoàn tiền, duyệt/đình chỉ/khôi phục cụm sân và nhật ký kiểm toán. Các trang quản trị nội dung/tài chính khác (đánh giá, báo cáo vi phạm, trust score, bảng kê doanh thu, cấu hình, broadcast) được tài liệu hóa tại miền tương ứng và liên kết ở đây.

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| AD-01 | Tổng quan, kiểm soát người chơi & đội | Implemented | [ad-01-admin-overview-players-teams.md](./ad-01-admin-overview-players-teams.md) |
| AD-02 | Giao dịch, hoàn tiền & đối soát hoàn tiền | Implemented | [ad-02-transactions-refund-reconciliation.md](./ad-02-transactions-refund-reconciliation.md) |
| AD-03 | Duyệt, đình chỉ & khôi phục cụm sân | Implemented | [ad-03-venue-moderation.md](./ad-03-venue-moderation.md) |
| AD-04 | Nhật ký kiểm toán quản trị | Implemented | [ad-04-admin-audit-log.md](./ad-04-admin-audit-log.md) |

## 3. Vai trò, đường vào & guard

- Tất cả API `/admin/*`, `/admin/venues/*`, `/admin/revenue/*`, `/admin/sports/*` yêu cầu `requireAuth`, vai trò `ADMIN` và `requireTrustedOrigin`.
- Frontend bọc các route `/quan-tri/*` bằng `AdminGuard`; footer toàn cục ẩn trên route admin. Danh sách route: `/quan-tri/tong-quan`, `/nguoi-choi`, `/doi`, `/giao-dich-hoan-tien`, `/chi-tiet-hoan-tien`, `/trust-score`, `/danh-gia`, `/bao-cao-vi-pham`, `/doanh-thu-doi-soat`, `/san-doi-tac`, `/duyet-doi-tac`, `/thong-bao`, `/cai-dat-he-thong`, `/mon-the-thao`, `/nhat-ky-quan-tri`.
- Tài khoản admin không có ví cá nhân theo seed (khác với đăng ký công khai chỉ cho PLAYER/VENUE_OWNER).

## 4. Quy tắc & điểm chung

- Ghi `admin_audit_log` cho nhiều thao tác quản trị (duyệt/đình chỉ/khôi phục sân, khóa/mở khóa người chơi, ẩn/khôi phục đội, đối soát hoàn tiền, xử lý khiếu nại uy tín, kiểm duyệt đánh giá, cập nhật báo cáo, cấu hình, broadcast, xử lý bảng kê); không phải mọi mutation đều ghi audit (cần đối chiếu từng tính năng).
- Trạng thái người dùng hoạt động chấp nhận cả `ACTIVE` và `Active` (di sản seed); khóa chỉ áp dụng cho `PLAYER`.
- Nhiều danh sách admin dùng inner join `court_bookings`/`venues` nên **trận `MANUAL` hoặc dữ liệu thiếu liên kết bị loại** khỏi danh sách (tổng quan attention, teams, transactions, refund detail). Đây là hành vi đã xác minh trong `admin.repository.ts`.
- Không có phân trang chuẩn cho hầu hết danh sách admin (giới hạn cứng 100/200 bản ghi); tìm kiếm dùng ILIKE.

## 5. Phụ thuộc & khoảng trống

- Đọc/ghi hầu hết bảng nghiệp vụ; phụ thuộc [Thông báo](../notifications-platform/overview.md) để gửi thông báo cho chủ sân/người chơi và [Doanh thu](../partner-revenue/overview.md) cho khiếu nại bảng kê.
- Hạn chế: không có phân quyền chi tiết giữa các admin; không có audit cho một số thao tác; xử lý hoàn tiền chỉ đánh dấu đối soát, không chuyển tiền; xuất dữ liệu báo cáo chưa có; không có nhật ký truy cập admin/đăng nhập.

## 6. Tài liệu liên quan

- [Tính năng theo vai trò](../../../technical/03-tinh-nang-theo-vai-tro.md)
- [API & phân quyền](../../../technical/05-api-xac-thuc-va-phan-quyen.md)
- [Kiểm thử & rủi ro](../../../technical/08-kiem-thu-chat-luong-va-rui-ro.md)
