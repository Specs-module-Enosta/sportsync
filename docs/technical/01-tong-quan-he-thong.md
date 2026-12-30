# 01. Tổng quan hệ thống

## 1. SportSync làm gì?

SportSync là một website cho phép:

- **Khách** xem sân, bản đồ sân, đội đang mở, yêu cầu tìm người chơi gấp (SOS), đăng ký/đăng nhập.
- **Người chơi** tạo đội/trận, vào trận có thu phí cọc, nạp ví, điểm danh bằng QR, đánh giá đồng đội, chat nhóm, báo cáo vi phạm, kháng nghị điểm uy tín.
- **Chủ sân** quản lý cụm sân, sân con, giá, lịch trống, khoá khung giờ, xử lý lượt đặt, xem đối soát doanh thu.
- **Quản trị viên** quản lý người dùng, đội, giao dịch/hoàn tiền, đánh giá, báo cáo vi phạm, cấu hình hệ thống, duyệt/đình chỉ sân, xử lý khiếu nại bảng kê doanh thu, gửi thông báo toàn hệ thống và bật chế độ bảo trì.

Chi tiết từng tính năng: [03-tinh-nang-theo-vai-tro.md](./03-tinh-nang-theo-vai-tro.md).

## 2. Kiến trúc tổng thể

```text
                        Người dùng (trình duyệt / điện thoại)
                                      |
                                      v
                 +---------------------------------------------+
                 |  FRONTEND (React + TypeScript + Vite)       |
                 |  - Chạy trên Vercel                         |
                 |  - Gọi API qua đường dẫn /api/...           |
                 |    (Vercel rewrites /api -> backend)        |
                 |  - Cũng có thể gọi trực tiếp VITE_API_URL   |
                 +----------------------+----------------------+
                                        |
                                        v  HTTPS + cookie phiên
                 +---------------------------------------------+
                 |  BACKEND API (Hono + TypeScript)            |
                 |  - Cloudflare Worker (staging / production) |
                 |  - Node.js server (dev / Docker)            |
                 |  - 123 định nghĩa route trong mã nguồn      |
                 +------+------------+-----------+-------------+
                        |            |           |
                        v            v           v
              +--------------+  +---------+  +---------------+
              | Neon         |  | PayOS   |  | Firebase FCM  |
              | PostgreSQL   |  | thanh   |  | thông báo đẩy |
              | (32 bảng)    |  | toán/QR |  | (web push)    |
              +--------------+  +---------+  +---------------+
                        ^
                        | (đọc/ghi thêm)
              +---------+----------+  +-----------------------+
              | Cloudinary         |  | OpenStreetMap /       |
              | ảnh bìa cụm sân    |  | Nominatim (bản đồ,    |
              |                    |  | địa chỉ, toạ độ)      |
              +--------------------+  +-----------------------+
```

### Các thành phần

| Thành phần | Công nghệ | Nhiệm vụ | Chạy ở đâu |
| --- | --- | --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Leaflet (bản đồ), qrcode.react, Firebase SDK | Hiển thị giao diện, gọi API, quản lý trạng thái màn hình | Vercel (môi trường thật), Vite dev server (local) |
| Backend | Node >= 24, TypeScript, Hono 5, Drizzle ORM, Zod, bcryptjs, `@neondatabase/serverless` | Xử lý nghiệp vụ, xác thực, thanh toán, thông báo, cung cấp API | Cloudflare Workers (thật), Node server (local/Docker) |
| Cơ sở dữ liệu | PostgreSQL 18 (Neon serverless) | Lưu toàn bộ dữ liệu nghiệp vụ | Neon (cloud) |
| Thanh toán | PayOS (link thanh toán + QR + webhook) | Thu cọc/quyết toán trận, nạp ví | PayOS cloud, gọi từ backend |
| Thông báo đẩy | Firebase Cloud Messaging HTTP v1 | Đẩy thông báo web cho người dùng có đăng ký thiết bị | Google, gọi từ backend |
| Ảnh sân | Cloudinary | Lưu ảnh bìa cụm sân (JPEG/PNG/WebP ≤ 5 MB) | Cloudinary cloud |
| Bản đồ/địa chỉ | Leaflet + OpenStreetMap tiles + Nominatim | Hiển thị bản đồ, chuyển địa chỉ thành toạ độ và ngược lại | Trình duyệt + backend gọi Nominatim |
| CI/CD | GitHub Actions | Kiểm tra, test, build, đẩy ảnh Docker lên GHCR, deploy backend | GitHub |

## 3. Hai môi trường thật

| Môi trường | Nhánh GitHub | Backend Worker | Frontend |
| --- | --- | --- | --- |
| Staging (thử nghiệm) | `staging` | `sportsync-backend-staging` | `sportsync-frontend-staging.vercel.app` |
| Production (khách hàng) | `develop` (nhánh mặc định) | `sportsync-backend` | `sportsync-frontend.vercel.app` |

- Vercel có `vercel.json` định tuyến `/api/*`: nếu domain là `sportsync-frontend.vercel.app` thì chuyển về Worker production, còn lại chuyển về Worker staging. Nhờ vậy frontend gọi `/api/...` mà không cần cấu hình CORS phức tạp.
- Backend chỉ cho phép **đúng một origin** (miền frontend tương ứng) qua CORS, cấu hình trong `apps/backend/wrangler.jsonc`.
- Danh sách tên biến môi trường và quy trình deploy: [07-trien-khai-van-hanh-ci-cd.md](./07-trien-khai-van-hanh-ci-cd.md).

## 4. Các luồng nghiệp vụ chính (góc nhìn PM)

### 4.1 Khách xem và đặt sân

```text
Khách mở web
  -> xem danh sách sân / bản đồ (API công khai /public/venues)
  -> xem chi tiết sân + khung giờ trống (GET /public/venues/:id?date=...)
  -> đăng nhập
  -> chọn khung giờ, bấm đặt sân trực tiếp (POST /bookings/direct)
  -> hệ thống khoá khung giờ, tạo booking CONFIRMED, gửi thông báo cho khách và chủ sân
```

Lưu ý: đặt sân trực tiếp (`DIRECT`) **chưa thu tiền online**; trạng thái `CONFIRMED` chỉ nghĩa là đã giữ sân, tiền ghi nhận `UNCOLLECTED` (chưa thu). Chủ sân có thể liên hệ thu sau.

### 4.2 Người chơi tạo đội (kèo) có thu cọc

```text
Người chơi tạo đội (chọn sân đối tác hoặc nhập địa điểm tay)
  -> hệ thống tạo phòng trận DRAFT (chờ thanh toán cọc của chủ kèo) + giữ slot sân (PENDING_APPROVAL)
  -> chủ kèo thanh toán cọc qua PayOS hoặc ví -> trận OPEN, hiển thị công khai
  -> người khác bấm tham gia -> giữ chỗ HOLD có thời hạn -> thanh toán cọc -> PAID
  -> chủ sân duyệt hoặc từ chối booking của trận
  -> đến giờ chốt (cutoff): cron kiểm tra số người đã trả tiền tối thiểu
       + nếu không đủ/không được duyệt: huỷ trận, hoàn đúng số tiền đã trả vào ví
       + nếu đủ tiền sân: CONFIRMED
       + nếu thiếu tiền sân: gửi yêu cầu quyết toán (settlement) cho chủ kèo
  -> trước giờ bắt đầu: điểm danh bằng QR do chủ kèo tạo
  -> sau trận: đánh giá đồng đội, cập nhật uy tín
```

### 4.3 Ví điện tử

- Mỗi tài khoản có tối đa một ví `PERSONAL`.
- Nạp tiền: tạo lệnh nạp 10.000–10.000.000 VND → link/QR PayOS hết hạn sau 15 phút (hoặc theo cấu hình) → webhook PayOS xác nhận → cộng tiền vào ví, ghi lịch sử giao dịch, gửi thông báo. Nếu webhook không tới được (ví dụ localhost), backend có cơ chế chủ động hỏi PayOS khi người dùng mở ví hoặc trạng thái nạp tiền.
- Thanh toán trận bằng ví: trừ tiền trong cùng giao dịch với xác nhận chỗ, không có tiền rời hệ thống.
- Hoàn tiền khi trận bị huỷ/rút lui: cộng lại vào ví (không có chi trả về ngân hàng tự động).

### 4.4 Đối soát doanh thu chủ sân

- Doanh thu chỉ tính booking loại `MATCH` đã `CONFIRMED` (không tính `GUEST`, `DIRECT`, tiền cọc lẻ).
- Bảng kê tạo theo nửa tháng (`H1`: ngày 1–15, `H2`: ngày 16–cuối tháng), tạo khi chủ sân mở trang doanh thu tháng đã kết thúc kỳ.
- Phí dịch vụ nền tảng: **5%** (`500` basis points), làm tròn đến đồng.
- Chủ sân xác nhận hoặc khiếu nại; admin xử lý khiếu nại (xác nhận hoặc trả lại để chủ sân xác nhận lại). Xác nhận bảng kê **không** phải giao dịch chuyển tiền.

### 4.5 Thông báo

- Mọi sự kiện nghiệp vụ quan trọng đều ghi một bản ghi vào bảng `notifications` (trong cùng giao dịch với nghiệp vụ).
- Chuông thông báo trên web lấy danh sách, số chưa đọc, đánh dấu đã đọc.
- Nếu người dùng đăng ký thiết bị, cron mỗi phút gửi thêm push qua Firebase; push lỗi/không cấu hình thì thông báo vẫn nằm trong ứng dụng.

### 4.6 Tác vụ chạy nền (cron)

Chỉ **Cloudflare Worker** có cron (bản Node không có lịch chạy nền):

| Lịch | Giờ Việt Nam | Việc làm |
| --- | --- | --- |
| Mỗi phút (`* * * * *`) | cả ngày | `closeDue`: chốt các trận đến hạn, huỷ/hoàn tiền nếu thiếu điều kiện; đồng thời gửi thông báo đẩy còn tồn |
| `10 17 * * *` (UTC) | 00:10 mỗi ngày | Sinh tự động khung giờ cho các sân có bật lịch tuần (`court_schedules`) |

Mã nguồn: `apps/backend/src/worker.ts`.

## 5. Nguyên tắc dữ liệu & thời gian

- **Múi giờ**: mọi mốc thời gian lưu UTC (`timestamp with time zone`); "ngày Việt Nam" tính bằng UTC+07:00. Ví dụ kỳ `H1` là từ 00:00 ngày 1 đến 00:00 ngày 16 giờ Việt Nam.
- **Tiền**: VND, backend tự quyết định số tiền (trừ giá sân nhập tay được kiểm tra hợp lệ).
- **Xác thực**: cookie `sportsync_session` (httpOnly, có chữ ký HMAC bằng `AUTH_SECRET`, hạn 7 ngày). Đổi mật khẩu tăng `auth_version` khiến mọi phiên cũ mất hiệu lực.
- **Tính toàn vẹn**: các thao tác đặt sân/thanh toán/hoàn tiền dùng **transaction** và khoá dòng (`FOR UPDATE`) để tránh 2 người đặt cùng một slot hoặc trừ tiền 2 lần.
- **Xác thực đầu vào**: mọi API dùng Zod để kiểm tra dữ liệu; API thay đổi dữ liệu còn kiểm tra `Origin` tin cậy (`requireTrustedOrigin`).

## 6. Quy mô mã nguồn (ước lượng từ code hiện tại)

| Hạng mục | Số lượng | Ghi chú |
| --- | --- | --- |
| Trang/component trang frontend | 108 file `.tsx` trong `apps/frontend/src/pages` | Khai báo thành 96 route trong `registry.ts` (có trang dùng chung cho nhiều route trạng thái) |
| File TypeScript frontend | 172 file `.ts/.tsx` trong `apps/frontend/src` | Gồm 20 file trong `src/lib` (15 file gọi API + 5 tiện ích) |
| File module backend | 87 file `.ts` trong `apps/backend/src/modules` | Chia theo 16 module nghiệp vụ (17 file `*.routes.ts`) |
| Route backend khai báo | 123 định nghĩa route trong các file `*.routes.ts` | Một số chức năng có nhiều route cùng nhóm (ví dụ quyết định booking) |
| Bảng cơ sở dữ liệu | 32 bảng | 13 file schema theo nhóm |
| File test backend | 24 file trong `apps/backend/test` (+ 1 file tích hợp trong `test-local`) | Chạy bằng `node --test` |
| Migration | 1 baseline + 9 file SQL bổ sung | Nằm trong `apps/backend/src/db/migrations` |

Xem thêm chi tiết từng phần ở các tài liệu tiếp theo.
