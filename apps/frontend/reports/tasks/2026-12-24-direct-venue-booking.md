# Chi tiết sân và đặt sân trực tiếp — frontend

## Yêu cầu và phạm vi

Người dùng muốn hoàn thiện trang chi tiết sân, đặt sân trực tiếp và kiểm thử E2E. Đã chốt: người chơi đặt slot trống được xác nhận ngay; **chưa thu tiền trực tuyến**; PayOS sandbox chỉ dành cho kiểm thử riêng những luồng thanh toán đã có. Nhánh `feat/booking-direct-venue-flow` từ local `develop`; không commit/merge/push/deploy.

## Thay đổi

- `src/lib/public-venues-api.ts`: đọc chi tiết sân/ngày và slot trống từ API thực; validate phản hồi và xử lý lỗi; gửi yêu cầu đặt sân kèm cookie phiên.
- `src/pages/public/PartnerVenues.tsx`: thẻ sân dẫn đến chi tiết theo ID/ngày; bỏ thông điệp “chưa mở”.
- `src/pages/public/VenueDetails.tsx`: chi tiết, chọn ngày/slot, giá, trạng thái tải/rỗng/lỗi/thử lại, xác nhận đặt sân khi signed-in PLAYER, hiển thị mã đặt và **chưa thu tiền**; 401 chuyển đăng nhập, 409 tải lại lịch.
- `src/pages/public/GuestVenueDetails.tsx`, `VenueBookingSelectTimeSlot.tsx`: bỏ lịch/giá/hình ảnh mẫu; trỏ về chi tiết sân theo ID hoặc yêu cầu chọn sân.
- `src/pages/public/SignIn.tsx`: người chơi đăng nhập từ chi tiết sân trở về đúng sân; chỉ chấp nhận đường dẫn nội bộ đã giới hạn.
- `src/lib/matches-api.ts`: tên loại booking DIRECT trong danh sách chủ sân. `README.md`: hợp đồng và ranh giới thanh toán.

## Kiểm tra và giới hạn

`npm run lint`, `npm run typecheck`, `npm run build`: đạt. Browser local kiểm tra route chi tiết thiếu ID hiển thị lỗi rõ và không có console error. Không có test runner frontend. Chưa xác minh browser E2E với dữ liệu sân/tài khoản thật trên Neon; không tự tạo dữ liệu mẫu. Frontend phụ thuộc backend GET `/public/venues/:id` và POST `/bookings/direct` đồng bộ trong nhánh này; cần kiểm thử tích hợp sau khi backend hoàn tất. Chưa xác minh PayOS sandbox hoặc giao dịch thật; một booking CONFIRMED **không** đồng nghĩa đã thanh toán.
