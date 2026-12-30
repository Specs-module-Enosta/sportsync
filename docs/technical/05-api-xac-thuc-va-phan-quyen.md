# 05. API, xác thực và phân quyền

## 1. API là gì và gọi thế nào?

- Backend cung cấp **HTTP JSON API**: frontend gửi yêu cầu (`GET`, `POST`, `PATCH`, `PUT`, `DELETE`) tới đường dẫn như `/matches`, `/wallets/me`... và nhận JSON.
- Toàn bộ route được khai báo tại `apps/backend/src/app.ts` (123 định nghĩa route trong các file `*.routes.ts`).
- Gốc API:
  - Khi chạy local qua Vite: `/api/*` được proxy sang backend (bỏ tiền tố `/api`). Ví dụ `GET http://localhost:5173/api/health` → backend `/health`.
  - Khi chạy trên Vercel: `/api/*` được rewrite sang Worker tương ứng (production hoặc staging).
  - Có thể gọi trực tiếp Worker qua `VITE_API_URL` (không qua `/api`).
- Định dạng lỗi: luôn là JSON `{ "error": "thông điệp" }` kèm mã HTTP. Các mã thường gặp:

| Mã | Ý nghĩa | Ví dụ |
| --- | --- | --- |
| 200/201/204 | Thành công (201 khi tạo mới) | Đặt sân thành công trả 201 |
| 400 | Dữ liệu gửi lên không hợp lệ | Thiếu trường, sai định dạng ngày, sai UUID |
| 401 | Chưa đăng nhập / phiên hết hạn / sai thông tin đăng nhập | Thiếu cookie hoặc mật khẩu sai |
| 403 | Không có quyền / `Origin` không tin cậy | Player gọi API admin |
| 404 | Không tìm thấy | Sân không tồn tại hoặc không thuộc về chủ sân |
| 409 | Xung đột trạng thái | Slot đã có người đặt, không đủ số dư ví |
| 422 | Không xác định được địa chỉ | Geocode thất bại |
| 502/503 | Dịch vụ ngoài lỗi hoặc chưa cấu hình | PayOS/Cloudinary/Firebase chưa cấu hình, DB thiếu, hệ thống bảo trì (503 với `error: "MAINTENANCE"`) |
| 500 | Lỗi không mong đợi (có log server) | — |

- Nhiều endpoint giới hạn kích thước/tần suất dữ liệu: ví dụ danh sách công khai tối đa 100, nạp ví tối thiểu 10.000 / tối đa 10.000.000 VND, ảnh ≤ 5 MB, ghi chú/tìm kiếm ≤ 100–500 ký tự tuỳ trường.

## 2. Nhóm endpoint theo tiền tố

| Tiền tố | Yêu cầu đăng nhập | Vai trò | Mục đích chính |
| --- | --- | --- | --- |
| `/health`, `/health/ready` | Không | — | Kiểm tra sống/ sẵn sàng (DB) |
| `/public/venues`, `/public/teams`, `/public/sos`, `/public/sports`, `/public/settings` | Không (một số hỗ trợ `optionalAuth`) | — | Dữ liệu công khai |
| `/users/signUp`, `/users/signIn`, `/users/signOut` | Không | — | Xác thực; đăng ký chỉ cho `PLAYER`/`VENUE_OWNER` |
| `/users/changePassword`, `/users/me`, `/users/me/profile`, `/users/:id` | Có | Mọi người (một số giới hạn) | Tài khoản, hồ sơ |
| `/players/*` | Có | `PLAYER` | Tổng quan, đội, điểm danh, danh sách chờ, kỹ năng, booking, SOS |
| `/players/teams/:id/messages` | Có | `PLAYER` (thành viên/chủ kèo) | Chat nhóm |
| `/matches/*` | Có | `PLAYER` (một số cho cả chủ kèo/admin) | Tạo/join/thanh toán/rút/huỷ trận, xem hoàn tiền |
| `/bookings/*` | Có | Chủ sân (`GET/POST /bookings/...`), riêng `POST /bookings/direct` cho `PLAYER` | Quản lý lượt đặt của chủ sân; đặt trực tiếp của người chơi |
| `/court-slots` | Có | Mọi người đã đăng nhập | Liệt kê slot còn trống (tối đa 100) |
| `/courts/*` | Có | `VENUE_OWNER` | Quản lý cụm sân, sân, lịch, slot, giá, hồ sơ chủ sân |
| `/revenue/*` | Có | `VENUE_OWNER` | Xem/xác nhận/khiếu nại bảng kê |
| `/wallets/*` | Có | Mọi người đã đăng nhập | Ví, nạp tiền |
| `/notifications/*` | Có | Mọi người đã đăng nhập | Thông báo, token FCM |
| `/reviews/public` | Không | — | Đánh giá công khai |
| `/reviews/me`, `POST /reviews` | Có | `PLAYER` (theo nghiệp vụ) | Đánh giá của tôi / gửi đánh giá |
| `/reports/*`, `/reputation/*` | Có | Mọi người đã đăng nhập | Báo cáo vi phạm, kháng nghị điểm uy tín |
| `/admin/*` | Có | `ADMIN` | Toàn bộ quản trị (trừ `/admin/venues` và `/admin/revenue` là nhóm route riêng cùng quyền ADMIN) |
| `/payments/payos/webhook` | Không (xác thực bằng chữ ký HMAC của PayOS) | — | Nhận kết quả thanh toán trận và nạp ví |

Ghi chú: các endpoint thay đổi dữ liệu (POST/PATCH/PUT/DELETE) hầu hết yêu cầu thêm `Origin` tin cậy (`requireTrustedOrigin`) ngoài cookie hợp lệ.

## 3. Đăng nhập & phiên làm việc

```text
Đăng ký (POST /users/signUp)
  - Bắt buộc: username (chữ thường, 3-30 ký tự, bắt đầu bằng chữ), phone (số di động VN 10 số, chuẩn hoá),
    password (>= 8 ký tự, <= 72 byte), role PLAYER|VENUE_OWNER
  - Tuỳ chọn: email, displayName
  - Mật khẩu băm bcrypt (cost 12)
  - Tạo tài khoản ACTIVE + ví PERSONAL + thông báo chào mừng trong cùng transaction
  - Đặt cookie phiên -> trả { user } (không bao giờ trả password_hash)

Đăng nhập (POST /users/signIn)
  - Nhập identifier (username / email / số điện thoại) + password
  - Chỉ tài khoản ACTIVE; sai -> 401
  - Đặt cookie phiên -> trả { user }

Cookie phiên: sportsync_session
  - Giá trị được ký HMAC bằng AUTH_SECRET (>= 32 ký tự), chứa userId + auth_version + hạn 7 ngày
  - httpOnly (JavaScript không đọc được), path=/, SameSite=None; Secure khi HTTPS, SameSite=Lax khi HTTP
  - Frontend gọi API với credentials: "include"

Đổi mật khẩu (POST /users/changePassword)
  - Cần mật khẩu hiện tại + mật khẩu mới khác mật khẩu cũ
  - Tăng auth_version -> mọi phiên cũ hết hiệu lực; sau đó xoá cookie hiện tại (đăng xuất)

Đăng xuất (POST /users/signOut)
  - Chỉ xoá cookie; không cần AUTH_SECRET và không cần đăng nhập
```

Hạn chế cần biết:

- Phiên là **stateless** (không lưu danh sách phiên ở server). Muốn thu hồi mọi phiên của một người, hiện chỉ có cách tăng `auth_version` (đổi mật khẩu) hoặc khoá tài khoản (`status = LOCKED`, khi đó `requireAuth` từ chối).
- **Chưa có API quên mật khẩu / OTP / đặt lại mật khẩu**. Hai trang frontend `/quen-mat-khau`, `/dat-lai-mat-khau` hiện chưa nối vào backend.
- Chưa có đăng nhập bằng mạng xã hội, chưa có xác thực 2 lớp (2FA).

## 4. Phân quyền

### 4.1 Ba vai trò

| Vai trò (`users.role`) | Ý nghĩa | Đăng ký tự do? |
| --- | --- | --- |
| `PLAYER` | Người chơi | Có |
| `VENUE_OWNER` | Chủ sân/đối tác | Có (chọn khi đăng ký) |
| `ADMIN` | Quản trị viên | Không — chỉ có qua seed hoặc gán trong DB |

### 4.2 Kiểm tra quyền ở 2 lớp

1. **Backend là nơi quyết định cuối cùng**: mọi API kiểm tra cookie, trạng thái tài khoản, role và quyền sở hữu dữ liệu (ví dụ chủ sân chỉ thao tác được trên sân/booking của mình; người dùng chỉ xem hoặc huỷ dữ liệu của mình tuỳ endpoint).
2. **Frontend chỉ hỗ trợ trải nghiệm**: các guard `OwnerGuard`, `AdminGuard`, `CreateTeamGuard`, `VenueSetupGuard` chặn vào trang sai vai trò hoặc chưa có sân, nhưng nếu bỏ qua guard thì backend vẫn từ chối.

### 4.3 Trạng thái tài khoản

- Tài khoản mới tạo có `status = ACTIVE`.
- Admin có thể khoá (`LOCKED`) hoặc mở khoá tài khoản `PLAYER` kèm lý do; tài khoản `LOCKED` không qua được `requireAuth`.
- Một số dữ liệu cũ có thể dùng `Active` (chữ A hoa) — backend chấp nhận cả `ACTIVE` và `Active`.

## 5. Bảo mật API

| Cơ chế | Chi tiết | Nằm ở |
| --- | --- | --- |
| Chống CSRF | Với request thay đổi dữ liệu, header `Origin` phải trùng origin của API hoặc `CORS_ALLOWED_ORIGIN`; thiếu/sai trả 403 | `middlewares/trusted-origin.ts` |
| CORS | Chỉ cấp phép cho đúng một origin cấu hình; preflight `OPTIONS` sai trả 403; mọi response có `Vary: Origin` | `middlewares/cors.ts` |
| Cookie | `httpOnly`, ký HMAC, `SameSite=None` khi HTTPS, `Secure` | `system/auth` |
| Mật khẩu | bcrypt cost 12; không lưu/không trả mật khẩu | `system/auth/auth.password.ts` |
| Xác thực đầu vào | Zod schema cho body/query/param, từ chối trường lạ ở nhiều endpoint | các file `*.schema.ts` |
| Webhook PayOS | Xác thực chữ ký HMAC bằng `PAYOS_CHECKSUM_KEY` trước khi xử lý; chống trùng bằng `event_key` | `matches.service.ts` → `matches.repository.ts` |
| Chống đoán/trùng mã | Mã QR điểm danh ký HMAC, hết hạn 15 phút; kiểm tra thời gian mở điểm danh | `player.service.ts` |
| Không rò dữ liệu công khai | API công khai không trả email, SĐT, mã đơn, link thanh toán | `public-*` |
| Kiểm soát giao dịch | Transaction + khoá dòng khi đặt sân/thanh toán/hoàn tiền/đối soát | repository |

### Điều còn thiếu (cần biết khi đánh giá rủi ro)

- **Không có rate limiting** (giới hạn số lần gọi) cho đăng nhập, đăng ký hay API công khai — mã nguồn backend không có cơ chế nào.
- **Không có CAPTCHA**, không có khoá tài khoản tạm thời sau nhiều lần đăng nhập sai.
- **Không có quên mật khẩu/OTP** như đã nêu.
- Không có logging tập trung có cấu trúc; lỗi được `console.error` (xem log Cloudflare/GitHub Actions tuỳ môi trường).
- Không có header bảo mật bổ sung ở tầng nginx/Vercel (CSP, HSTS...) trong cấu hình repo (Vercel/Cloudflare có thể tự thêm một phần).

## 6. Một số quy tắc nghiệp vụ quan trọng hay bị hỏi

| Chủ đề | Quy tắc trong code |
| --- | --- |
| Slot sân | Một slot chỉ có tối đa 1 booking đang hiệu lực (`PENDING_APPROVAL`/`APPROVED`/`CONFIRMED`), bảo đảm bằng unique index + khoá dòng |
| Booking trực tiếp | `POST /bookings/direct` chỉ cho `PLAYER`, slot phải thuộc sân `ACTIVE`, sân con `ACTIVE`, môn đang bật (chỉ BADMINTON/PICKLEBALL/FOOTBALL), chưa bị khoá, chưa qua giờ, nằm trong giờ mở/đóng cửa của cụm sân và giá hợp lệ; trả `CONFIRMED` + `paymentStatus: UNCOLLECTED` |
| Đặt sân theo trận | Tạo trận ở sân đối tác sinh booking `MATCH` trạng thái `PENDING_APPROVAL`, cần chủ sân duyệt trước cutoff; địa điểm tự nhập (`MANUAL`) không cần duyệt, không tính vào doanh thu sân |
| Giữ chỗ khi tham gia | `HOLD` có thời hạn `hold_minutes` của môn (mặc định 10 phút, có thể theo cấu hình hệ thống); hết hạn tự huỷ khi được xử lý |
| Cọc / quyết toán | Cọc mặc định theo môn trong seed: bóng đá 20.000, pickleball 20.000, cầu lông 10.000 VND (admin sửa được); giữ chỗ 10 phút; cutoff 120 phút trước giờ bắt đầu (cả 3 môn trong seed — cấu hình theo từng môn); thời hạn quyết toán 15 phút |
| Hoàn tiền | Chỉ cộng vào **ví nội bộ**; không có API chi tiền về ngân hàng |
| Doanh thu đối tác | Chỉ tính booking `MATCH` + `CONFIRMED`; phí dịch vụ 5%; bảng kê theo nửa tháng; xác nhận bảng kê không tạo giao dịch tiền |
| Bảo trì | Khi bật, hầu hết API trả 503 `MAINTENANCE`; các đường miễn trừ: `/health`, `/public/settings`, `/admin/*`, `/users/signIn`, `/users/signOut`, `/users/me*`, `/payments/payos/webhook` |
| Giới hạn danh sách | Nhiều danh sách trả tối đa 100 bản ghi; không có phân trang chuẩn hoá toàn hệ thống (một số API có cursor như thông báo/chat) |
| Xoá dữ liệu | Xoá mềm với tin nhắn chat; một số bản ghi có thể bị xoá cứng nếu không còn ràng buộc (xem service tương ứng trước khi thao tác DB) |
