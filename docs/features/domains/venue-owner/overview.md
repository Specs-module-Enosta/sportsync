# Tổng quan miền: Vận hành chủ sân (`venue-owner`)

## 1. Phạm vi

Công cụ cho vai trò `VENUE_OWNER`: hồ sơ đối tác, tạo/quản lý cụm sân, sân con, định dạng thi đấu, bảng giá, lịch tuần sinh khung giờ tự động, khung giờ thủ công/khóa bảo trì và xử lý lượt đặt sân của khách (bao gồm thu tiền mặt, hủy & hoàn tiền).

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| VO-01 | Hồ sơ đối tác & onboarding chủ sân | Partially Implemented | [vo-01-owner-profile-onboarding.md](./vo-01-owner-profile-onboarding.md) |
| VO-02 | Quản lý cụm sân, ảnh, vị trí & trạng thái | Implemented | [vo-02-venue-management.md](./vo-02-venue-management.md) |
| VO-03 | Quản lý sân con, định dạng & bảng giá | Implemented | [vo-03-courts-formats-pricing.md](./vo-03-courts-formats-pricing.md) |
| VO-04 | Lịch tuần & sinh khung giờ tự động | Implemented | [vo-04-schedule-auto-slots.md](./vo-04-schedule-auto-slots.md) |
| VO-05 | Khung giờ thủ công, khóa/mở khóa & bảo trì | Implemented | [vo-05-manual-slots-locks.md](./vo-05-manual-slots-locks.md) |
| VO-06 | Quản lý lượt đặt sân của khách | Implemented | [vo-06-owner-bookings.md](./vo-06-owner-bookings.md) |

## 3. Vai trò, đường vào & guard

- Toàn bộ API `/courts/*` yêu cầu `requireAuth` + vai trò `VENUE_OWNER` + `requireTrustedOrigin`.
- Frontend bọc mọi route `/doi-tac/*` bằng `OwnerGuard` (chặn vai trò khác, chuyển hướng đăng nhập/không đủ quyền).
- `VenueSetupGuard` áp dụng cho `/doi-tac/san-bang-gia`, `/doi-tac/lich-trong-bao-tri`, `/doi-tac/them-san`: nếu chủ sân chưa có cụm sân nào, chuyển về `/doi-tac/tong-quan`.
- Các trang chính: `/doi-tac/tong-quan`, `/doi-tac/thong-tin-chu-san`, `/doi-tac/them-san`, `/doi-tac/thong-tin-cum-san`, `/doi-tac/san-bang-gia`, `/doi-tac/lich-trong-bao-tri`, `/doi-tac/quan-ly-luot-dat`, `/doi-tac/chi-tiet-luot-dat`.
- Cụm sân mới tạo hiện **tự động `ACTIVE`** (`reviewNote = "Auto-approved on registration"`); quy trình duyệt `PENDING_REVIEW` chỉ còn cho dữ liệu cũ (xem [AD-03](../administration/ad-03-venue-moderation.md)).

## 4. Quy tắc & ràng buộc nổi bật

- Giờ mở/đóng cửa dạng `HH:MM`, bắt buộc `closeTime > openTime`; mặc định UI `00:00–24:00`. Khung giờ phải nằm trong giờ mở cửa.
- Sân con gắn cụm sân + môn đang hoạt động; định dạng thi đấu phải thuộc danh sách hợp lệ của môn (`match-formats.ts`).
- Múi giờ tính toán: Việt Nam (+07:00). Không cho tạo/sửa khung giờ trong quá khứ hoặc trùng lặp; khung giờ đã khóa không sửa/xóa; khung giờ có lịch sử booking không xóa được; sân/cụm sân có lịch sử booking hoặc bảng kê đối soát không xóa được.
- Ảnh bìa cụm sân upload qua Cloudinary; khi thay/xóa ảnh sẽ dọn ảnh cũ (best-effort, lỗi cleanup được log).
- Sinh khung giờ tự động: lịch tuần theo sân (0=Chủ nhật → 6=Thứ bảy), thời lượng 15–240 phút, giá nguyên dương, `closedDates` tối đa 366 ngày; cron Worker chạy hằng ngày 00:10 giờ VN để sinh trước 7 ngày; `ensure-week` tạo lịch mặc định 30 phút/100.000đ nếu chưa có.
- Xử lý lượt đặt: duyệt/từ chối (lý do bắt buộc khi từ chối), ghi nhận thanh toán thủ công, hủy kèm hoàn tiền; xem [VO-06](./vo-06-owner-bookings.md).

## 5. Phụ thuộc & khoảng trống

- Phụ thuộc: Cloudinary (ảnh), Nominatim (tọa độ), PayOS/hoàn tiền qua module matches, notifications, cron Worker.
- Phụ thuộc dữ liệu: `venues`, `courts`, `court_slots`, `court_schedules`, `court_bookings`, `booking_manual_events`, `reconciliation_statements`, `match_rooms`.
- Hạn chế: không có API xóa tài khoản/đóng tài khoản chủ sân; onboarding pháp lý chỉ là trang chuyển hướng; `createGuestBooking` (đặt hộ khách) còn service/test nhưng **không có route được mount**; `PENDING_REVIEW` không còn xuất hiện với cụm sân mới; Frontend chưa có test tự động.

## 6. Tài liệu liên quan

- [Tổng quan kỹ thuật](../../../technical/01-tong-quan-he-thong.md)
- [Tính năng theo vai trò](../../../technical/03-tinh-nang-theo-vai-tro.md)
- [Mô hình dữ liệu](../../../technical/04-mo-hinh-du-lieu.md)
- [Tích hợp bên ngoài](../../../technical/06-tich-hop-ben-ngoai.md)
