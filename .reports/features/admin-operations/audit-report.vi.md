# Báo cáo hoàn thiện vai trò quản trị viên

Ngày: 25/12/2026
Nhánh: `feat/admin-complete`
Trạng thái: **Đã hoàn thiện các hạng mục còn thiếu trong báo cáo kiểm tra trước**

## 1. Các hạng mục đã bổ sung

### Cài đặt hệ thống có hiệu lực
- Thêm API công khai `GET /public/settings` trả tên hệ thống, thông tin hỗ trợ, trạng thái bảo trì, chính sách hủy và các tham số vận hành.
- Thêm middleware bảo trì: khi đến khung giờ bảo trì, các API không thiết yếu trả `503` kèm thông báo. API quản trị, đăng nhập quản trị, kiểm tra sức khỏe, webhook thanh toán và `/public/settings` vẫn hoạt động.
- Frontend hiển thị banner bảo trì, tên hệ thống trong tiêu đề trang, thông tin hỗ trợ và chính sách hủy ở chân trang.
- `paymentTimeoutMinutes` được dùng cho thời hạn thanh toán nạp ví và thời gian giữ chỗ trong trận mới.
- `withdrawalCutoffHours` được dùng khi người chơi rút khỏi trận.
- `bookingCancelCutoffHours` được dùng khi hủy lượt đặt sân trực tiếp/khách.
- Các thay đổi chỉ áp dụng cho giao dịch/lượt tạo mới, không sửa dữ liệu cũ.

### Duyệt hồ sơ đối tác có đầy đủ lịch sử
- Thêm migration `0011_uneven_the_order.sql` với các cột `reviewed_at`, `reviewed_by_user_id`, `review_note` trên bảng `venues`.
- Khi duyệt hoặc từ chối, backend lưu lý do, thời gian, người duyệt và ghi `admin_audit_log` (`VENUE_APPROVED` hoặc `VENUE_REJECTED`).
- Trang Sân đối tác hiển thị ghi chú duyệt hồ sơ và thời gian duyệt.

### Luồng người dùng cho kiểm duyệt
- Thêm API đánh giá:
  - `GET /reviews/public`: danh sách đánh giá công khai, chỉ gồm đánh giá đang hiển thị/đã duyệt và ẩn danh tính người đánh giá.
  - `GET /reviews/me`: người chơi xem lượt cần đánh giá, đánh giá đã gửi và đã nhận.
  - `POST /reviews`: gửi đánh giá sau khi trận đã bắt đầu; chặn tự đánh giá và đánh giá trùng; tạo sự kiện điểm uy tín để người chơi có thể khiếu nại.
- Thêm `GET /reputation/me` để người chơi xem điểm, sự kiện và lịch sử khiếu nại.
- Thêm `GET /reports/options` để lấy người chơi cùng trận làm lựa chọn báo cáo.
- Viết lại trang Điểm uy tín: xem điểm thật, gửi khiếu nại theo sự kiện, xem lịch sử.
- Viết lại trang Đánh giá người chơi: gửi đánh giá, xem đánh giá đã nhận/đã gửi và đánh giá công khai.
- Thêm trang Báo cáo vi phạm `/nguoi-choi/bao-cao-vi-pham`: chọn trận/người chơi, loại vi phạm, mô tả và gửi báo cáo thật.

### Màn hình quản trị còn thiếu
- Thêm trang **Cấu hình môn thể thao** `/quan-tri/mon-the-thao`: xem và sửa tiền cọc, thời gian giữ chỗ, hạn chót đăng ký, hạn quyết toán. Backend thêm `GET /admin/sports`; `PATCH /admin/sports/:code` đã có và được bảo vệ quyền ADMIN.
- Thêm trang **Nhật ký quản trị** `/quan-tri/nhat-ky-quan-tri`: tìm kiếm/lọc theo loại đối tượng và hành động; backend thêm `GET /admin/audit-log`.
- Thêm **Gửi thông báo hàng loạt** trong trang Thông báo quản trị: chọn nhóm nhận, tiêu đề, nội dung, ghi chú kiểm toán; backend thêm `POST /admin/notifications/broadcast`. Ghi thông báo vào hộp thư người dùng và ghi nhật ký quản trị; kích hoạt gửi đẩy nếu cấu hình FCM hoạt động.
- Menu quản trị dùng chung `AdminLayout`; bổ sung hai mục mới vào nhóm Hệ thống. Mục Thông báo vẫn không nằm trên menu theo yêu cầu trước; truy cập qua chuông thông báo.

## 2. Kiểm tra đã chạy

- `npm run db:migrate` tại backend: đã áp dụng migration `0011_uneven_the_order.sql` thành công.
- Docker đang chạy; backend healthy, frontend HTTP 200.
- Backend `npm run lint`: đạt.
- Backend `npm test`: đạt **119/119** test.
- Backend `npx wrangler deploy --dry-run --env staging`: đạt.
- Frontend `npm run typecheck`: đạt.
- Frontend `npm run lint`: đạt.
- Frontend `npm run build`: đạt.
- Kiểm tra API trực tiếp qua proxy frontend (đăng nhập quản trị):
  - `GET /api/public/settings`: 200.
  - `GET /api/admin/sports`: 200.
  - `GET /api/admin/audit-log`: 200.
  - `GET /api/admin/venues?status=ALL`: 200.
  - `GET /api/reviews/me`: 200.
  - `GET /api/reviews/public`: 200.
  - `GET /api/reputation/me`: 200.
  - `GET /api/reports/options`: 200.
  - `POST /api/admin/notifications/broadcast` nhóm ADMIN: 201, tạo 2 thông báo và ghi nhật ký.
- `git diff --check`: đạt, chỉ còn cảnh báo xuống dòng CRLF của Git.

## 3. Giới hạn còn lại

- Chưa bấm kiểm tra giao diện trên trình duyệt; các trang mới chưa được xem trực quan.
- Kho lưu giấy tờ xác minh hồ sơ đối tác vẫn chưa có; hiện lưu lý do duyệt/từ chối, người duyệt và thời gian duyệt.
- Gửi thông báo hàng loạt tạo thông báo trong ứng dụng; gửi đẩy FCM phụ thuộc cấu hình FCM và tiến trình gửi nền.
- Tài khoản quản trị test: `admin@sportsync.dev` / `SportSync@123`.
