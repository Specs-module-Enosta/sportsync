# 06. Tích hợp dịch vụ bên ngoài

Hệ thống phụ thuộc 5 nhóm dịch vụ ngoài. Nếu một trong số này chưa cấu hình hoặc lỗi, phần chức năng tương ứng sẽ báo lỗi (503/502) hoặc bị tắt chứ không sập toàn bộ.

## 1. Tổng quan phụ thuộc

| Dịch vụ | Dùng cho | Bắt buộc để chạy? | Khi thiếu/chưa cấu hình |
| --- | --- | --- | --- |
| Neon PostgreSQL | Toàn bộ dữ liệu | Có (hầu hết API) | `/health/ready` trả 503; các API dữ liệu trả 503 "Database not configured" |
| PayOS | Nạp ví, thu cọc/quyết toán trận | Không bắt buộc để chạy cơ bản | API tạo link trả lỗi/`paymentProviderUnavailable`; người dùng vẫn tạo được trận nhưng không có mã QR thanh toán |
| Firebase Cloud Messaging | Push web | Không | Backend log cảnh báo "FCM is disabled"; thông báo vẫn lưu trong ứng dụng |
| Cloudinary | Ảnh bìa cụm sân | Không (trừ khi upload ảnh) | API upload ảnh trả 503 "Venue image uploads are not configured" |
| OpenStreetMap / Nominatim | Bản đồ và geocode địa chỉ | Không bắt buộc (frontend có thể cần mạng tới tile OSM) | Không resolve được toạ độ → lỗi 422, hoặc sân không có toạ độ trên bản đồ |

## 2. PayOS (thanh toán)

- **Luồng**: backend tạo payment request qua API PayOS (`PAYOS_API_URL`, mặc định `https://api-merchant.payos.vn`) → lưu `checkoutUrl` và `qrCode` → trả cho frontend hiển thị QR/link → người dùng thanh toán trên app ngân hàng → PayOS gọi webhook `POST /payments/payos/webhook` → backend xác thực chữ ký bằng `PAYOS_CHECKSUM_KEY` → cộng tiền/đánh dấu thanh toán theo đúng nghiệp vụ (chống trùng bằng `order_code`/`event_key`).
- **Webhook là nguồn xác nhận thanh toán tin cậy**. Trang return/cancel của PayOS chỉ đưa người dùng về lại frontend; **không bao giờ** đánh dấu đã thanh toán từ phía trình duyệt.
- **Cơ chế dự phòng**: khi mở ví/lệnh nạp/chi tiết trận, backend có thể chủ động gọi API truy vấn giao dịch của PayOS (`GET /v2/payment-requests/{orderCode}`) để đồng bộ nếu webhook chưa tới (hữu ích trên localhost). Chỉ dữ liệu PayOS trả về có trạng thái `PAID`, đúng số tiền, đúng link, đủ `reference` mới được tính.
- **Trường hợp lệch dữ liệu** (sai số tiền, giao dịch đã xử lý, mã đơn lạ...): backend ghi nhận trạng thái cần đối soát (`NEEDS_RECONCILIATION`), **không cộng tiền/không xác nhận**, gửi thông báo cho admin và người dùng liên quan.
- **Cấu hình PayOS** (`apps/backend/.env.example`): `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_API_URL`, `PAYOS_RETURN_URL`, `PAYOS_CANCEL_URL`. Trong `wrangler.jsonc`, `PAYOS_API_URL`/`RETURN_URL`/`CANCEL_URL` được khai báo theo từng môi trường; các khóa bí mật phải đặt bằng `wrangler secret put` (không nằm trong repo).
- **Yêu cầu vận hành**: trong môi trường thật phải cấu hình webhook trên trang quản trị PayOS trỏ về `https://<worker-domain>/payments/payos/webhook`. Nếu webhook không tới được, thanh toán chỉ được đồng bộ khi người dùng quay lại trang có gọi API kiểm tra (ví dụ mở lại trang giao dịch).

## 3. Firebase Cloud Messaging (thông báo đẩy web)

- **Kiến trúc**: frontend đăng ký service worker `public/firebase-messaging-sw.js`, lấy token thiết bị qua Firebase SDK và gửi token lên backend (`POST /notifications/tokens`). Backend lưu vào `fcm_device_tokens`.
- **Gửi push**: sau một số hành động (thanh toán/đặt sân/duyệt sân/broadcast của admin...) controller gọi `schedulePendingNotificationDispatch`, và cron mỗi phút quét bù các thông báo chưa gửi (`push_sent_at IS NULL`, tối đa 50 thông báo/lần), ký JWT service account bằng Web Crypto và gọi Firebase HTTP v1 API. Không dùng Firebase Admin SDK (vì chạy trên Cloudflare Worker).
- **Frontend**:
  - Biến `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID` (tuỳ chọn), `VITE_FIREBASE_VAPID_KEY` — **an toàn để công khai** (được nhúng vào bundle tại thời điểm build).
  - Khi có thông báo foreground, app chỉ làm mới chuông thông báo chứ không hiện popup; thông báo nền do service worker hiển thị và mở đúng đường dẫn nội bộ đã lưu trong thông báo.
- **Backend**: bí mật `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` đặt bằng `wrangler secret put` trên từng môi trường. **Không bao giờ** đặt private key vào `VITE_*`.
- **Rủi ro**: push phụ thuộc HTTPS + VAPID + cấu hình Firebase project trùng khớp; nếu token hết hạn/không hợp lệ backend tự vô hiệu token (`active=false`). Push thất bại không làm mất thông báo trong app.

## 4. Cloudinary (ảnh cụm sân)

- Chỉ backend giữ `CLOUDINARY_URL` (dạng `cloudinary://<api_key>:<api_secret>@<cloud_name>`), không lộ ra frontend.
- Upload ký chữ ký SHA-1 bằng Web Crypto, giới hạn **JPEG/PNG/WebP ≤ 5 MB**, `public_id` ngẫu nhiên `sportsync/venues/<uuid>`.
- Khi thay/xoá ảnh, backend xoá ảnh cũ trên Cloudinary (lỗi xoá được log nhưng không chặn thao tác chính).
- Biến cần cấu hình: `CLOUDINARY_URL` (backend secret).

## 5. OpenStreetMap, Nominatim và Leaflet (bản đồ)

- **Frontend**: hiển thị bản đồ bằng Leaflet với tile OpenStreetMap (miễn phí, không cần khóa API). Có bộ chọn toạ độ (`LocationPicker`) khi chủ sân nhập địa chỉ.
- **Backend**:
  - Khi tạo/cập nhật địa chỉ cụm sân, backend gọi Nominatim để chuyển địa chỉ thành `latitude/longitude` và lưu lại (cache tự nhiên trong DB).
  - `POST /courts/location/resolve` cho phép chủ sân tìm địa chỉ, Plus Code hoặc ngược lại từ toạ độ ra địa chỉ.
  - Danh sách sân công khai tự bổ sung toạ độ cho sân cũ chưa có (tối đa **1 lần geocode mỗi request**), tuân thủ giới hạn fair-use của Nominatim; mã có bộ giới hạn tần suất gọi Nominatim (1 request/giây/phiên bản chạy — xem `src/geocoding.ts`).
- **Rủi ro**: OpenStreetMap/Nominatim là dịch vụ công cộng miễn phí có chính sách fair-use; nếu lượng truy cập lớn cần chuyển sang nhà cung cấp bản đồ có trả phí hoặc tự dựng. Nếu mạng chặn workers.dev (một số mạng công ty), bản đồ vẫn tải được từ trình duyệt người dùng nhưng geocode từ backend có thể lỗi.

## 6. Biến môi trường cần cấu hình (chỉ nêu tên, không nêu giá trị)

### Backend (`apps/backend/.env.example` và secret của Worker)

| Biến | Bắt buộc | Tác dụng |
| --- | --- | --- |
| `DATABASE_URL` | Có | Chuỗi kết nối Neon PostgreSQL (secret) |
| `AUTH_SECRET` | Có | Khóa ký cookie phiên, tối thiểu 32 ký tự (secret) |
| `CORS_ALLOWED_ORIGIN` | Có khi chạy khác origin (trong repo đã đặt theo môi trường trong `wrangler.jsonc`) | Origin frontend được phép |
| `PORT` | Không (mặc định 3000) | Cổng server Node, không dùng trên Worker |
| `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` | Không (tắt thanh toán nếu thiếu) | Xác thực PayOS (secret) |
| `PAYOS_API_URL`, `PAYOS_RETURN_URL`, `PAYOS_CANCEL_URL` | Không | Cấu hình đường dẫn PayOS (có biến trong `wrangler.jsonc`) |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Không | Service account FCM (secret) |
| `CLOUDINARY_URL` | Không | Tài khoản Cloudinary (secret) |

### Frontend (`apps/frontend/.env.example`)

| Biến | Bắt buộc | Tác dụng |
| --- | --- | --- |
| `VITE_API_URL` | Không (mặc định `/api`) | Gốc đường dẫn API, được nhúng vào bundle lúc build |
| `VITE_APP_NAME` | Không | Tên ứng dụng mặc định trên tiêu đề trang |
| `VITE_FIREBASE_*` | Không | Cấu hình Firebase web (công khai) |
| `VITE_FIREBASE_VAPID_KEY` | Không | Khóa push web Firebase (công khai) |

Lưu ý bảo mật: mọi biến `VITE_*` đều **công khai trong mã nguồn gửi xuống trình duyệt**. Không đặt khóa bí mật thật (PayOS secret, Cloudinary secret, DB URL, Firebase private key, AUTH_SECRET) vào biến `VITE_*`.

## 7. Dịch vụ nội bộ khác

- **GitHub Container Registry (GHCR)**: nơi lưu ảnh Docker `sportsync-monorepo-backend` và `sportsync-monorepo-frontend` sau mỗi lần CI thành công trên nhánh `develop`/`staging`.
- **Vercel**: hosting frontend (rewrite `/api` về Worker).
- **Cloudflare Workers**: chạy backend API + cron; `wrangler.jsonc` có 2 môi trường `staging` và `production`.
- **Neon**: PostgreSQL serverless; `apps/backend/neon.ts` cấu hình chính sách branch (branch không phải mặc định tự hết hạn sau 7 ngày).
