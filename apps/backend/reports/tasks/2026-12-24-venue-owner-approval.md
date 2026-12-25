# Báo cáo task backend — Duyệt cụm sân chủ sân

## Yêu cầu và kết quả

Người dùng chọn làm toàn bộ cổng đối tác theo từng đợt, bắt đầu đợt 1: chủ sân tự đăng ký cụm sân, tự khai báo sân con/giá/lịch trống; quản trị viên chỉ duyệt cụm sân đăng ký. Chỉ cụm sân đã duyệt và sân đang hoạt động mới được công khai khung giờ và nhận đặt chỗ. Sửa tên/địa chỉ/khu vực/thành phố của cụm sân đã duyệt hoặc bị từ chối sẽ đưa cụm sân về chờ duyệt lại mà không xóa khung giờ hay lượt đặt đã có.

Đã triển khai API trong Hono dùng chung cho Node và Cloudflare Worker:

- `POST /courts/venues` — chủ sân đang hoạt động tạo cụm sân của chính mình; trạng thái luôn là `PENDING_REVIEW`, trường trạng thái/chủ sở hữu do client gửi bị từ chối.
- `GET /courts/venues` — chỉ trả cụm sân thuộc chủ sân đang đăng nhập.
- `PATCH /courts/venues/:venueId` — chỉ sửa trường định danh của cụm sân thuộc sở hữu; cụm `ACTIVE` hoặc `INACTIVE` tự thành `PENDING_REVIEW` nguyên tử trong câu lệnh cập nhật, không đụng khung giờ/lượt đặt.
- `GET /admin/venues?status=...` — chỉ ADMIN xem danh sách cụm sân theo trạng thái, kèm email chủ sân.
- `POST /admin/venues/:venueId/decision` — chỉ ADMIN duyệt/từ chối cụm sân đang chờ; từ chối bắt buộc lý do không rỗng; duyệt thành `ACTIVE`, từ chối thành `INACTIVE`; quyết định lại trả 409, không tìm thấy trả 404.
- `GET /court-slots` lọc cụm sân/sân `ACTIVE` trước khi giới hạn kết quả; `POST /matches` kiểm tra lại trạng thái sân và cụm sân trước khi tạo booking/payment để chặn cửa sổ đua trạng thái.
- Các thao tác ghi yêu cầu phiên hợp lệ, đúng vai trò và `Origin` tin cậy; kiểm tra quyền sở hữu ở tầng service/repository.

## Nhánh và commit

- Repository: `Sportsync-backend`
- Nhánh: `feat/venue-owner-approval`, tạo từ local `develop`.
- Chưa commit (người dùng chưa yêu cầu commit).
- Không áp dụng migration; thay đổi dùng schema hiện có.

## Tệp thay đổi

- `README.md`
- `src/app.ts`
- `src/modules/courts/admin-venues.controller.ts` (mới)
- `src/modules/courts/admin-venues.routes.ts` (mới)
- `src/modules/courts/admin-venues.schema.ts` (mới)
- `src/modules/courts/admin-venues.service.ts` (mới)
- `src/modules/courts/courts.controller.ts`
- `src/modules/courts/courts.repository.ts`
- `src/modules/courts/courts.routes.ts`
- `src/modules/courts/courts.schema.ts`
- `src/modules/courts/courts.service.ts`
- `src/modules/matches/matches.repository.ts`
- `test/venue-approval.test.mjs` (mới)

## Kiểm tra

- `npm run lint` (`tsc --noEmit`): đạt.
- `npm test` (build rồi `node --test test/*.test.mjs`): đạt **51/51** test, gồm kiểm tra schema, giả lập repository/service cho trạng thái duyệt/sửa, kiểm tra truy vấn lọc slot và kiểm tra xác thực endpoint trên cả Node lẫn Worker.
- `npm run build`: đạt.
- `npx wrangler deploy --dry-run --env staging`: đóng gói Worker thử nghiệm thành công, không triển khai.
- `git diff --check`: không có lỗi khoảng trắng.

## Giới hạn và việc tiếp theo

- Chưa kiểm thử tích hợp với Neon thật hoặc trình duyệt thật vì chưa có database kiểm thử được xác nhận; các test hiện dùng đối tượng giả lập cho tầng DB.
- Lý do từ chối được kiểm tra bắt buộc nhưng chưa được lưu th   ành lịch sử/biên bản kiểm duyệt; chưa lưu giấy tờ xác minh hay gửi thông báo cho chủ sân khi có quyết định. Cần chốt schema/audit nếu muốn retention đầy đủ.
- Màn hình chủ sân có thể resubmit bằng cách sửa trường định danh của cụm sân `INACTIVE`; hệ thống không phân biệt cụm bị từ chối với cụm bị tạm ngưng khác.
- Chưa triển khai đợt 2 (đặt sân hộ khách) và đợt 3 (doanh thu/đối soát ghi nhận thủ công); đây là phạm vi các đợt sau người dùng đã đồng ý chia giai đoạn.
