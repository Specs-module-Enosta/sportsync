# 03. Danh sách tính năng theo vai trò

Ghi chú: đường dẫn bắt đầu bằng `/` là đường dẫn trang trên trình duyệt (frontend). "API" là nhóm endpoint backend tương ứng. Trạng thái được ghi theo mã trong cơ sở dữ liệu để tiện đối chiếu khi họp với kỹ thuật.

## 1. Khách chưa đăng nhập (Public)

| Tính năng | Trang | API chính | Ghi chú |
| --- | --- | --- | --- |
| Trang chủ | `/` | `/public/settings`, `/public/sports` | Hiển thị tên hệ thống, banner bảo trì (nếu có), footer hỗ trợ/chính sách |
| Xem môn thể thao | (dùng trong trang chủ, bộ lọc) | `GET /public/sports` | Chỉ trả môn đang bật |
| Khám phá đội đang mở | `/kham-pha-doi`, `/kham-pha-doi-khach` | `GET /public/teams?search=&sport=` | Tối đa 100 đội, ẩn đội đã bị ẩn, lọc theo môn/tìm kiếm |
| Chi tiết đội công khai | `/chi-tiet-doi`, `/chi-tiet-doi-khach` | `GET /public/teams/:id` | Danh sách thành viên đang hoạt động, số tiền cọc đã thu; không lộ email/SĐT/mã đơn |
| Xác nhận tham gia đội (khách) | `/xac-nhan-tham-gia-doi` | (dùng API trận đấu sau khi đăng nhập) | Trang mời tham gia |
| Tìm người chơi SOS | `/tim-nguoi-gap-sos`, `/tim-nguoi-gap-sos-khach` | `GET /public/sos?sport=&radius=` | Bán kính 2/5/10 km |
| Tìm sân đối tác | `/san-doi-tac`, `/chi-tiet-san`, `/chi-tiet-san-khach` | `GET /public/venues`, `GET /public/venues/:id?date=` | Lọc theo tên, môn, khu vực, ngày, giờ; chỉ sân `ACTIVE`, sân con `ACTIVE`, môn bật, giá hợp lệ, slot tương lai chưa có booking |
| Bản đồ sân Đà Nẵng | `/ban-do-san-da-nang`, `/ban-do-san-khach` | `/public/venues` | Leaflet + OpenStreetMap; tự geocode sân cũ chưa có toạ độ (tối đa 1 lần/request) |
| Chọn khung giờ đặt sân | `/dat-san-chon-khung-gio` | `/public/venues/:id` | Chỉ xem; đặt thật cần đăng nhập |
| Đăng ký tài khoản | `/dang-ky`, `/dang-ky-thiet-lap-ho-so` | `POST /users/signUp` | Cần username, số ĐT VN, mật khẩu; email tuỳ chọn; chọn vai trò `PLAYER` hoặc `VENUE_OWNER` |
| Đăng nhập | `/dang-nhap` | `POST /users/signIn` | Nhập username / email / số điện thoại + mật khẩu |
| Quên / đặt lại mật khẩu | `/quen-mat-khau`, `/dat-lai-mat-khau` | **Chưa có API** | Trang giao diện tồn tại nhưng backend chưa có chức năng gửi SMS/email khôi phục |
| Trang pháp lý | `/dieu-khoan-su-dung`, `/chinh-sach-bao-mat` | — | Nội dung tĩnh |
| Đăng ký làm chủ sân | `/chu-san-ho-so-dang-ky-doi-tac` và các bước `/chu-san-*` | `POST /users/signUp` (role `VENUE_OWNER`) | Hiện chuyển hướng theo luồng onboarding; tài khoản mới `ACTIVE` ngay, chưa có bảng duyệt hồ sơ pháp lý riêng |
| Thanh toán (trang nhận kết quả PayOS) | `/thanh-toan`, `/trang-thai/thanh-toan-*` | `GET /wallets/topups/:id`, `GET /matches/:id` | Hiển thị QR/link và trạng thái; không bao giờ tự đánh dấu "đã thanh toán" từ phía trình duyệt |

## 2. Người chơi (`PLAYER`)

### 2.1 Tài khoản & hồ sơ

| Tính năng | Trang | API | Ghi chú |
| --- | --- | --- | --- |
| Tổng quan người chơi | `/nguoi-choi/tong-quan` | `GET /players/overview` | Uy tín, kỹ năng, đội sắp tới, việc cần làm (thanh toán đang chờ, đánh giá chờ làm) |
| Hồ sơ cá nhân | `/nguoi-choi/ho-so-ca-nhan`, `/nguoi-choi/chinh-sua-ho-so` | `GET/PATCH /users/me/profile` | `displayName`, `bio`, `readyToPlay`; giới hạn 80/500 ký tự |
| Kỹ năng thể thao | `/nguoi-choi/trinh-do-the-thao` | `GET /players/skills`, `PUT /players/skills/:code` | Tự đánh giá mức 0–10 theo từng môn |
| Trust Score (điểm uy tín) | `/nguoi-choi/trust-score` | `GET /reputation/me`, `POST /reputation/appeals` | Xem điểm, lịch sử sự kiện, gửi kháng nghị kèm bằng chứng |
| Trung tâm thông báo | `/nguoi-choi/trung-tam-thong-bao` | `/notifications` | Danh sách, đánh dấu đã đọc, bật/tắt nhận push trên thiết bị |
| Đổi mật khẩu | `/doi-mat-khau` | `POST /users/changePassword` | Cần mật khẩu hiện tại; đổi xong mọi phiên cũ mất hiệu lực |
| Đăng xuất | (menu tài khoản) | `POST /users/signOut` | Xoá cookie phiên |

### 2.2 Đội / trận đấu

| Tính năng | Trang | API | Ghi chú |
| --- | --- | --- | --- |
| Danh sách đội của tôi | `/nguoi-choi/doi-cua-toi` | `GET /players/teams?scope=all\|upcoming\|history` | Lọc sắp tới / lịch sử |
| Chi tiết đội của tôi | `/nguoi-choi/chi-tiet-doi-cua-toi` | `GET /players/teams/:id` | Thành viên, trạng thái thanh toán, chat, điểm danh |
| Lịch sử ghép trận | `/nguoi-choi/lich-su-ghep-tran` | `GET /players/history` | Thống kê tổng trận, số buổi có mặt, tỷ lệ điểm danh, đánh giá chờ làm |
| Tạo đội mới (4 bước) | `/tao-doi-1-thong-tin-doi` → `/tao-doi-4-xac-nhan` | `POST /matches` | Chọn sân đối tác hoặc địa điểm tự nhập (`MANUAL`), môn, số người, trình độ, loại `FIND_PLAYERS`/`FRIENDLY` |
| Tìm đội đang mở (trong ứng dụng) | `/kham-pha-doi`, `/tim-nguoi-gap-sos` | `GET /matches?sport=&date=` | Danh sách trận `OPEN` tối đa 100 |
| Tham gia trận | (trong chi tiết đội) | `POST /matches/:id/join` | Tạo giữ chỗ `HOLD` có thời hạn, kèm yêu cầu thanh toán cọc |
| Xem chi tiết trận | `/nguoi-choi/chi-tiet-doi-cua-toi` | `GET /matches/:id` | Chỉ chủ kèo xem bản nháp; tự đồng bộ trạng thái thanh toán từ PayOS khi mở |
| Thanh toán cọc/quyết toán | `/trang-thai/thanh-toan-*` | `POST /matches/:id/payment-link`, `POST /matches/:id/payments/wallet` | Tạo/retry link PayOS hoặc trả bằng ví |
| Quyết toán phần còn lại | (trong chi tiết trận) | `POST /matches/:id/settlement` | Dành cho chủ kèo khi tiền cọc chưa đủ tiền sân |
| Rút lui khỏi trận | (trong chi tiết trận) | `POST /matches/:id/withdraw` | Trước giờ chốt (cutoff); hoàn tiền vào ví |
| Huỷ trận | (trong chi tiết trận) | `POST /matches/:id/cancel` | Chủ kèo trước cutoff, hoặc ADMIN; bắt buộc lý do |
| Xem hoàn tiền của trận | (trong chi tiết trận) | `GET /matches/:id/refunds` | Người tham gia chỉ thấy hoàn tiền của mình |
| Vào / rời danh sách chờ | `/trang-thai/vao-danh-sach-cho`, `/nguoi-choi/danh-sach-cho-rut-lui` | `POST/DELETE /players/teams/:id/waitlist` | Khi trận đã đủ người |
| Xoá người trong danh sách chờ | `/nguoi-choi/danh-sach-cho-rut-lui` | `POST /players/teams/:id/waitlist/:participantId/remove` | Dành cho đội trưởng |
| Điểm danh QR | `/nguoi-choi/diem-danh-qr`, `/nguoi-choi/ma-qr-diem-danh`, `/trang-thai/diem-danh-thanh-cong` | `GET /players/teams/:id/checkin-token`, `POST /players/teams/:id/checkin` | Chủ kèo tạo mã (hiệu lực 15 phút, mở trước 3h và sau tối đa 24h so với giờ bắt đầu); thành viên quét để có mặt `PRESENT` |
| Chat nhóm đội | `/nguoi-choi/nhom-chat-doi` | `GET/POST /players/teams/:id/messages`, `POST .../chat/read`, `DELETE .../messages/:messageId` | Chỉ chủ kèo và thành viên đang hoạt động; đọc-only khi trận `CANCELLED`/`EXPIRED`; người gửi hoặc đội trưởng được xoá (xoá mềm) |
| Post tìm người gấp (SOS) | `/nguoi-choi/dang-tim-nguoi-gap-sos` | `GET/POST /players/sos`, `POST /players/sos/:id/close` | Gắn với một trận; số người cần và bán kính |
| Trạng thái đặt sân của tôi | `/nguoi-choi/trang-thai-dat-san` | `GET /players/bookings` | Các booking liên quan tới người chơi |
| Trạng thái hoàn tiền / rút lui | `/nguoi-choi/trang-thai-hoan-tien` | `/matches/:id/refunds` | Màn hình đội trưởng theo dõi hoàn tiền |
| Quản lý đội (đội trưởng) | `/nguoi-choi/quan-ly-doi` | `/players/teams/:id` | Màn hình điều phối thành viên/trạng thái |

### 2.3 Ví & giao dịch

| Tính năng | Trang | API | Ghi chú |
| --- | --- | --- | --- |
| Xem số dư & lịch sử giao dịch | `/nguoi-choi/giao-dich-cua-toi` | `GET /wallets/me` | Trả số dư, tổng nạp trong tháng, lệnh nạp đang chờ, tối đa 100 giao dịch gần nhất |
| Nạp tiền | (trong trang giao dịch) | `POST /wallets/topups`, `GET /wallets/topups/:id`, `POST /wallets/topups/:id/link` | 10.000–10.000.000 VND; link PayOS hết hạn 15 phút; có retry link |

### 2.4 Đánh giá, báo cáo

| Tính năng | Trang | API | Ghi chú |
| --- | --- | --- | --- |
| Đánh giá người chơi khác | `/nguoi-choi/danh-gia-nguoi-choi` | `GET /reviews/me`, `POST /reviews` | 1–5 sao, nhận xét ≤ 1000 ký tự, gợi ý trình độ 0–10; đánh giá công khai qua `/reviews/public` |
| Báo cáo vi phạm | `/nguoi-choi/bao-cao-vi-pham` | `GET /reports/options`, `POST /reports` | Loại: `NO_SHOW`, `FAKE_ATTENDANCE`, `HARASSMENT`, `PAYMENT`, `OTHER`; không tự báo chính mình |
| Kháng nghị điểm uy tín | `/nguoi-choi/trust-score` | `POST /reputation/appeals` | Lý do 10–1000 ký tự, bằng chứng tuỳ chọn |

## 3. Chủ sân / Đối tác (`VENUE_OWNER`)

### 3.1 Hồ sơ & cụm sân

| Tính năng | Trang | API | Ghi chú |
| --- | --- | --- | --- |
| Tổng quan đối tác | `/doi-tac/tong-quan` | (tổng hợp từ API sân/booking) | Điểm vào khu đối tác |
| Thông tin chủ sân | `/doi-tac/thong-tin-chu-san` | `GET/PATCH /courts/owner-profile` | `displayName`, `phone` (VN), `bio` |
| Thông tin cụm sân | `/doi-tac/thong-tin-cum-san` | `GET/PATCH/DELETE /courts/venues/:id`, `POST /courts/location/resolve` | Nhập địa chỉ, chọn toạ độ trên bản đồ hoặc nhập Plus Code; sửa giờ mở/đóng (mặc định 00:00–24:00); ảnh bìa |
| Thêm cụm sân mới | `/doi-tac/them-san` | `POST /courts/venues` (JSON hoặc multipart kèm ảnh) | Có thể tạo kèm tối đa 3 nhóm sân con theo môn; **tự động `ACTIVE`** ngay khi tạo (không cần admin duyệt) |
| Bật/tắt cụm sân | `/doi-tac/thong-tin-cum-san` | `PATCH /courts/venues/:id/status` | Chủ sân chuyển `ACTIVE` ↔ `CLOSED`; nếu bị admin đình chỉ thì không tự mở lại được |
| Sân & bảng giá | `/doi-tac/san-bang-gia` | `GET/POST/PATCH/DELETE /courts`, `PATCH /courts/:id/pricing` | Tạo sửa xoá sân con; gán môn; loại trận (1v1, 2v2, 5v5, 7v7, 11v11); trạng thái sân `ACTIVE`/`MAINTENANCE`/`INACTIVE`; cập nhật giá hàng loạt theo khoảng ngày/giờ |
| Lịch trống & bảo trì | `/doi-tac/lich-trong-bao-tri` | `/courts/:id/schedule`, `/courts/:id/slots*`, `/courts/slots/ensure-week` | Tạo slot thủ công (tối đa 100/lần), sửa/xoá slot, khoá/mở khoá slot (lý do), cấu hình lịch tuần và ngày nghỉ, sinh slot tự động theo tuần, sinh slot cho tuần hiện tại |
| Ảnh cụm sân | `/doi-tac/thong-tin-cum-san` | `POST /courts/venues/:venueId/image` | JPEG/PNG/WebP ≤ 5 MB qua Cloudinary; thay ảnh sẽ xoá ảnh cũ |

### 3.2 Lượt đặt

| Tính năng | Trang | API | Ghi chú |
| --- | --- | --- | --- |
| Danh sách lượt đặt | `/doi-tac/quan-ly-luot-dat` | `GET /bookings?date=` | Gồm booking `MATCH`, `GUEST`, `DIRECT`; lọc theo ngày |
| Chi tiết lượt đặt | `/doi-tac/chi-tiet-luot-dat` | `GET /bookings/:id` | Tiền sân, cọc, trạng thái, thông tin khách (nếu có) |
| Duyệt / từ chối yêu cầu đặt (trận) | `/doi-tac/chi-tiet-luot-dat` | `POST /bookings/:id/decision` | Từ chối bắt buộc nhập lý do; chỉ chủ sân của sân đó |
| Ghi nhận thu tiền thủ công | `/doi-tac/chi-tiet-luot-dat` | `POST /bookings/:id/payment` | `CASH` hoặc `BANK_TRANSFER`, kèm ghi chú; **chỉ là bản ghi thủ công**, hệ thống không thu hộ/hoàn tiền hộ |
| Huỷ lượt đặt | `/doi-tac/chi-tiet-luot-dat` | `POST /bookings/:id/cancel` | Kèm lý do, có thể ghi nhận hoàn tiền thủ công; bị chặn nếu quá hạn chờ cấu hình (`booking_cancel_cutoff_hours`) |
| Xem trạng thái đặt sân | `/doi-tac/quan-ly-luot-dat` | — | Các màn hình trạng thái ở `pages/states` tái sử dụng trang chi tiết |

Lưu ý: hiện **không còn chức năng tạo booking cho khách (guest) từ giao diện**; mã backend `createGuestBooking` vẫn tồn tại nhưng không được gắn route trong `app.ts`. Dữ liệu guest lịch sử vẫn đọc được.

### 3.3 Doanh thu & đối soát

| Tính năng | Trang | API | Ghi chú |
| --- | --- | --- | --- |
| Tổng quan doanh thu tháng | `/doi-tac/doanh-thu-doi-soat` | `GET /revenue/overview?venueId=&month=YYYY-MM` | Chia 2 kỳ H1/H2; kỳ đã kết thúc có phát sinh sẽ tự tạo bảng kê `PENDING_PARTNER_CONFIRMATION`; hiển thị lịch sử tối đa 24 bảng kê gần nhất |
| Xác nhận bảng kê | `/doi-tac/doanh-thu-doi-soat` | `POST /revenue/statements/:id/confirm` | Chỉ từ `PENDING_PARTNER_CONFIRMATION`; ghi chú tuỳ chọn |
| Khiếu nại bảng kê | `/doi-tac/doanh-thu-doi-soat` | `POST /revenue/statements/:id/dispute` | Bắt buộc lý do 1–500 ký tự; chuyển `DISPUTED` |

## 4. Quản trị viên (`ADMIN`)

Tất cả API `/admin/*` yêu cầu role `ADMIN` và `Origin` tin cậy (trừ request GET).

| Nhóm | Trang | API | Việc làm |
| --- | --- | --- | --- |
| Tổng quan | `/quan-tri/tong-quan` | `GET /admin/overview` | Thống kê người chơi, trận mở, thanh toán hôm nay; cảnh báo sân/báo cáo/hoàn tiền chờ xử lý; trận cần chú ý |
| Người chơi | `/quan-tri/nguoi-choi` | `GET /admin/players`, `POST /admin/players/:id/status` | Tìm kiếm, lọc `ACTIVE`/`LOCKED`; khoá/mở khoá tài khoản `PLAYER` kèm lý do |
| Đội | `/quan-tri/doi` | `GET /admin/teams`, `POST /admin/teams/:id/visibility` | Tìm kiếm, lọc trạng thái trận; ẩn/khôi phục đội khỏi danh sách công khai kèm lý do |
| Giao dịch & hoàn tiền | `/quan-tri/giao-dich-hoan-tien`, `/quan-tri/chi-tiet-hoan-tien` | `GET /admin/transactions`, `GET /admin/transactions/:matchId/refunds`, `POST /admin/refunds/:id/reconcile` | Xem thanh toán/hoàn tiền; yêu cầu đối soát hoặc đánh dấu đã xử lý hoàn tiền |
| Trust Score | `/quan-tri/trust-score` | `GET /admin/trust-score`, `POST /admin/trust-score/appeals/:id/decision` | Xem điểm uy tín; chấp nhận/từ chối kháng nghị |
| Đánh giá | `/quan-tri/danh-gia` | `GET /admin/reviews`, `POST /admin/reviews/:id/moderate` | Ẩn hoặc giữ đánh giá (`HIDE`/`KEEP`) kèm lý do |
| Báo cáo vi phạm | `/quan-tri/bao-cao-vi-pham` | `GET /admin/violation-reports`, `POST /admin/violation-reports/:id/status` | Chuyển `PENDING` → `UNDER_VERIFICATION` → `CLOSED` |
| Thông báo | `/quan-tri/thong-bao` | `POST /admin/notifications/broadcast` | Gửi thông báo cho nhóm `ALL`/`PLAYER`/`VENUE_OWNER`/`ADMIN` |
| Sân đối tác | `/quan-tri/san-doi-tac`, `/quan-tri/duyet-doi-tac` | `GET /admin/venues`, `POST /admin/venues/:id/decision`, `.../suspend`, `.../restore` | Xem danh sách sân (lọc trạng thái, tìm kiếm); duyệt/từ chối sân `PENDING_REVIEW` cũ; đình chỉ sân `ACTIVE` (→ `INACTIVE`, lưu lý do) / khôi phục |
| Đối soát doanh thu | `/quan-tri/doi-soat-doanh-thu` | `GET /admin/revenue/statements`, `POST /admin/revenue/statements/:id/resolve` | Lọc theo trạng thái; xử lý bảng kê `DISPUTED` (`CONFIRM` hoặc `RETURN` kèm ghi chú) |
| Cấu hình môn thể thao | `/quan-tri/mon-the-thao` | `GET /admin/sports`, `PATCH /admin/sports/:code` | Bật/tắt môn; cấu hình cọc mặc định, thời gian giữ chỗ, cutoff, thời hạn quyết toán |
| Cài đặt hệ thống | `/quan-tri/cai-dat-he-thong` | `GET/PATCH /admin/settings`, `PATCH /admin/settings/maintenance` | Sửa tên hệ thống, hỗ trợ, chính sách huỷ, timeout thanh toán/rút tiền; lưu nháp hoặc áp dụng (bắt buộc ghi chú); bật bảo trì theo khung giờ |
| Nhật ký quản trị | `/quan-tri/nhat-ky-quan-tri` | `GET /admin/audit-log` | Tra cứu lịch sử thao tác quản trị theo từ khóa, loại đối tượng, hành động |

## 5. Tính năng nền tảng dùng chung

| Tính năng | Mô tả |
| --- | --- |
| Thông báo trong ứng dụng | Mọi sự kiện quan trọng sinh một thông báo theo người dùng; có danh mục `BOOKING`, `VENUE`, `WALLET`, `PAYMENT`, `MATCH`, `INVITATION`, `ACCOUNT`, `SYSTEM` |
| Thông báo đẩy web (FCM) | Token thiết bị lưu trong `fcm_device_tokens`; Worker gửi qua Firebase HTTP v1; không gửi được thì vẫn còn thông báo trong app |
| Chế độ bảo trì | Admin bật khung giờ bảo trì; backend chặn API (mã 503) và frontend hiện banner; vẫn cho phép đăng nhập/đăng xuất/health/webhook/admin |
| Cấu hình công khai | Tên hệ thống, email/SĐT hỗ trợ, chính sách huỷ hiển thị ở footer mọi trang |
| Giới hạn truy vấn | Nhiều danh sách giới hạn 100 bản ghi (đội công khai, sân công khai, giao dịch ví, slot trống) |
| Bảo mật | Mật khẩu bcrypt cost 12; cookie httpOnly có chữ ký; kiểm tra `Origin` cho request ghi; xoá/đổi mật khẩu tăng `auth_version`; API công khai không trả email/SĐT/mã đơn |
