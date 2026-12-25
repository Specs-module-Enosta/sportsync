# Báo cáo task frontend — Đặt sân hộ khách (đợt 2 cổng đối tác)

## Yêu cầu và kết quả

Triển khai đợt 2 theo giao diện cổng đối tác hiện có và các quy tắc người dùng đã chốt: chủ sân đặt sân hộ khách trên khung giờ thật, ghi nhận thông tin khách và thanh toán thủ công, lượt tạo xong ở trạng thái đã xác nhận; lượt hộ khách hiển thị chung trong màn hình quản lý lượt đặt với nhãn “Đặt hộ khách”, không có duyệt/từ chối, trang chi tiết xử lý được lượt không có `matchId`.

Thay đổi chính:

- `src/lib/matches-api.ts`:
  - Mở rộng `Booking` với `bookingType`, `matchId: string | null`, `endsAt`, `courtName`, `totalPrice`, `guestName`, `guestPhone`, `note`, `paymentMethod`, `paymentStatus`; thêm type `GuestPaymentMethod`, `GuestPaymentStatus`, `GuestBookingInput`.
  - Thêm `createGuestBooking(input)` gọi `POST /bookings/guest` và kiểm tra phản hồi `GUEST`/`CONFIRMED`/`matchId === null`; cập nhật kiểm tra `getBookings` cho các trường mới.
  - Thêm helper hiển thị tiếng Việt cho trạng thái lượt đặt, loại lượt đặt, hình thức và trạng thái thu tiền thủ công.
- `src/pages/partner/PartnerBookVenueForGuest.tsx`:
  - Viết lại từ màn hình dữ liệu mẫu sang dữ liệu thật từ `getOwnerCourts()`: chỉ liệt kê cụm sân/sân `ACTIVE`, khung giờ `AVAILABLE` ở tương lai; chọn cụm sân, sân, ngày, khung giờ thật; mỗi lượt một khung giờ.
  - Form bắt buộc tên khách 2–120 ký tự và SĐT Việt Nam 10 chữ số (`03/05/07/08/09`), ghi chú tối đa 500 ký tự, chọn hình thức thanh toán tại sân và trạng thái thu tiền thủ công.
  - Popup xác nhận hiển thị đúng thông tin đã nhập và khung giờ đã chọn; gọi API thật khi xác nhận; có trạng thái tải, rỗng (chưa có cụm sân/sân hoạt động hoặc không còn khung giờ trống), lỗi kèm thử lại, thành công kèm liên kết tới trang chi tiết lượt đặt vừa tạo và quản lý lượt đặt.
  - Bỏ toàn bộ dữ liệu mẫu/ngày giả/nút điều hướng giả và thông báo “chưa thu tiền” cố định.
- `src/pages/partner/PartnerBookingManagement.tsx`:
  - Hiển thị chung lượt `MATCH` và `GUEST`, gắn nhãn “Đặt hộ khách”/“Đặt đội” và trạng thái tiếng Việt; lượt hộ khách hiển thị tên, SĐT, sân, tổng tiền, ghi nhận thanh toán thủ công và ghi chú.
  - Chỉ hiển thị nút Duyệt/Từ chối với lượt `MATCH` đang `PENDING_APPROVAL`; chặn xử lý quyết định ở hàm xử lý nếu không đúng loại/trạng thái.
  - Tìm kiếm thêm theo tên/SĐT khách, sân, ghi chú, loại lượt đặt; thêm nút “+ Đặt sân hộ khách”.
- `src/pages/partner/PartnerBookingDetails.tsx`:
  - Hiển thị loại lượt đặt, cụm sân/sân, giờ chơi, trạng thái; với lượt `GUEST` không đọc/gọi `matchId` và không hiển thị form duyệt/từ chối, chỉ hiển thị thông tin khách, tổng tiền, ghi nhận thanh toán thủ công và ghi chú.
  - Giữ luồng duyệt/từ chối cho lượt `MATCH` đang chờ duyệt; lượt `MATCH` khác trạng thái chỉ báo không thể xử lý.
- `README.md`: bổ sung mục mô tả luồng đặt sân hộ khách và lưu ý cần migration backend `0005_guest_booking_details.sql`.

## Nhánh và commit

- Repository: `Sportsync-frontend`
- Nhánh: `feat/venue-owner-approval`, tạo từ local `develop`; nhánh này đang chứa cả thay đổi đợt 1 và đợt 2 chưa commit.
- Chưa commit (người dùng chưa yêu cầu commit); không push/merge/deploy.
- Báo cáo đợt 1: `reports/tasks/2026-12-24-venue-owner-approval.md`.

## Tệp thay đổi (đợt 2)

- `README.md`
- `src/lib/matches-api.ts`
- `src/pages/partner/PartnerBookVenueForGuest.tsx`
- `src/pages/partner/PartnerBookingManagement.tsx`
- `src/pages/partner/PartnerBookingDetails.tsx`

## Kiểm tra

- `npm run lint` (ESLint): đạt.
- `npm run typecheck` (`tsc --noEmit`): đạt.
- `npm run build` (Vite): đạt.
- `git diff --check`: không phát hiện lỗi khoảng trắng (chỉ có cảnh báo LF/CRLF của Git trên Windows).
- Frontend không khai báo test runner trong `package.json`, nên không có bộ test frontend để chạy.

## Giới hạn và việc tiếp theo

- Chưa kiểm thử end-to-end trên trình duyệt với backend và Neon thật; cần database kiểm thử được xác nhận và áp dụng migration `0005_guest_booking_details.sql` trước khi kiểm thử thực tế.
- Đã có kiểm tra tĩnh và build; hành vi xung đột khung giờ, hết slot hoặc lỗi máy chủ mới được xử lý ở UI/API client, chưa có test trình duyệt tự động.
- Chưa có thao tác hủy hoặc cập nhật trạng thái thu tiền sau khi tạo lượt hộ khách trong giao diện (theo phạm vi đợt này).
- Màn hình “Doanh thu & đối soát” thuộc đợt 3, chưa được nối API trong đợt này.
