# Báo cáo task backend — Đặt sân hộ khách (đợt 2 cổng đối tác)

## Yêu cầu và kết quả

Triển khai đợt 2 theo các quy tắc người dùng đã chốt:

- Chủ sân chọn một khung giờ thật từ lịch của cụm sân/sân `ACTIVE` thuộc sở hữu, khung giờ phải còn trống và ở tương lai; mỗi lượt đặt là một khung giờ; chống trùng bằng khóa dòng và unique index hiện có.
- Lượt tạo xong ở trạng thái `CONFIRMED`, `bookingType: "GUEST"`, `matchId: null`, không tạo phòng trận/quỹ chung và không đi qua luồng duyệt/từ chối; chưa hỗ trợ hủy lượt hộ khách trong đợt này.
- Bổ sung dữ liệu khách và ghi nhận thanh toán thủ công: tên khách, số điện thoại, ghi chú, hình thức (`CASH`/`BANK_TRANSFER`), trạng thái thu tiền (`UNCOLLECTED`/`COLLECTED`). Hệ thống chỉ lưu ghi nhận thủ công, không tự thu/hoàn tiền.
- Bắt buộc tên 2–120 ký tự sau trim và SĐT di động Việt Nam 10 chữ số (`03/05/07/08/09` + 8 số); không chống trùng khách; ghi chú tối đa 500 ký tự.
- Danh sách lượt đặt của chủ sân trả chung cả lượt `MATCH` và `GUEST` để giao diện quản lý hiển thị nhãn “Đặt hộ khách”.

Thay đổi chính:

- `src/db/schema/bookings.ts`: thêm 5 cột nullable `guestName`, `guestPhone`, `note`, `paymentMethod`, `paymentStatus` vào `court_bookings`.
- `src/db/migrations/0005_guest_booking_details.sql`: migration mới chỉ gồm 5 câu `ALTER TABLE ... ADD COLUMN` nullable; kèm `meta/0005_snapshot.json` và entry idx 5 trong `meta/_journal.json`. **Chưa chạy migration.**
- `src/modules/matches/matches.schema.ts`: thêm `createGuestBookingSchema` strict (UUID slot, tên 2–120, SĐT regex `^0(3|5|7|8|9)\d{8}$`, ghi chú tối đa 500, enum hình thức/trạng thái thu tiền; từ chối trường lạ).
- `src/modules/matches/matches.repository.ts`:
  - `createGuestBooking`: transaction, `SELECT ... FOR UPDATE` trên `court_slots`, kiểm tra slot thuộc chủ sân (404 nếu thiếu/không sở hữu), cụm sân và sân `ACTIVE` (409), slot chưa bắt đầu và giá dương hợp lệ (409), insert `GUEST`/`CONFIRMED`/`depositAmount = 0`, `onConflictDoNothing()` trả 409 khi trùng slot; trả booking kèm `matchId: null`, giờ, tên sân/cụm sân, tổng tiền và thông tin khách/thanh toán.
  - `ownerBookings`: đổi sang `leftJoin(matchRooms)` để trả cả lượt hộ khách; trả thêm `bookingType`, `matchId` nullable, `endsAt`, `courtName`, `totalPrice`, thông tin khách/ghi chú/thanh toán.
- `src/modules/matches/matches.service.ts`: thêm `createGuestBooking`, chỉ cho `VENUE_OWNER`.
- `src/modules/matches/matches.controller.ts`, `matches.routes.ts`: thêm `POST /bookings/guest` (trả 201 `{ booking }`) trong nhóm đã có `requireAuth` + `requireTrustedOrigin`.
- `test/guest-booking.test.mjs`: test schema, tạo booking thành công, 404 slot thiếu/không sở hữu, 409 cụm-sân không hoạt động/slot đã qua/giá lỗi, 409 xung đột unique, truy vấn danh sách left join, service chặn vai trò khác 403, endpoint yêu cầu xác thực 401 trên cả Node và Worker.
- `README.md`, `docs/match-payment.md`: tài liệu hóa endpoint, quy tắc và lưu ý migration.

## Nhánh và commit

- Repository: `Sportsync-backend`
- Nhánh: `feat/venue-owner-approval`, tạo từ local `develop`; nhánh này đang chứa cả thay đổi đợt 1 và đợt 2 chưa commit.
- Chưa commit (người dùng chưa yêu cầu commit); không push/merge/deploy/chạy migration.
- Báo cáo đợt 1: `reports/tasks/2026-12-24-venue-owner-approval.md`.

## Tệp thay đổi (đợt 2)

- `README.md`
- `docs/match-payment.md`
- `src/db/schema/bookings.ts`
- `src/db/migrations/0005_guest_booking_details.sql` (mới)
- `src/db/migrations/meta/0005_snapshot.json` (mới)
- `src/db/migrations/meta/_journal.json`
- `src/modules/matches/matches.controller.ts`
- `src/modules/matches/matches.repository.ts`
- `src/modules/matches/matches.routes.ts`
- `src/modules/matches/matches.schema.ts`
- `src/modules/matches/matches.service.ts`
- `test/guest-booking.test.mjs` (mới)

## Kiểm tra

- `npm run lint` (`tsc --noEmit`): đạt.
- `npm test` (build rồi `node --test test/*.test.mjs`): đạt **59/59** test, gồm 8 test mới cho đặt hộ khách.
- `npm run build`: đạt (đã chạy trong `npm test`).
- `npx wrangler deploy --dry-run --env staging`: đóng gói Worker thử nghiệm thành công, không triển khai.
- Kiểm tra tĩnh migration: `0005_snapshot.json` nối đúng `prevId` của `0004_snapshot.json`, cột mới đều nullable, journal idx 5 khớp tên file, SQL gồm đúng 5 câu thêm cột nullable, các bảng khác không đổi.
- `git diff --check`: không phát hiện lỗi khoảng trắng (chỉ có cảnh báo LF/CRLF của Git trên Windows).

## Giới hạn và việc tiếp theo

- **Chưa chạy `npm run db:migrate`**; cần xác nhận database kiểm thử đích và được phép trước khi áp dụng `0005_guest_booking_details.sql`. Nếu chưa migrate, API sẽ lỗi khi đọc/ghi các cột mới.
- Chưa kiểm thử tích hợp với Neon thật hay trình duyệt thật trong phiên này; test mới dùng đối tượng giả lập cho tầng DB và chỉ kiểm tra 401 ở biên endpoint.
- Chưa hỗ trợ hủy/hoàn tiền/cập nhật trạng thái thu tiền sau khi tạo; đây là phạm vi đợt này theo quy tắc đã chốt.
- Chưa có thông báo đẩy cho chủ sân khi tạo lượt hộ khách (không cần theo quy tắc đã chốt).
- Đợt 3 (doanh thu/đối soát ghi nhận thủ công) chưa làm.
