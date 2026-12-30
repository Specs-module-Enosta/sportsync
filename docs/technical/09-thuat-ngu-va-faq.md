# 09. Thuật ngữ và câu hỏi thường gặp

Tài liệu này giải thích các từ kỹ thuật xuất hiện trong bộ tài liệu và trong các buổi họp với đội phát triển, kèm các câu hỏi thường gặp của quản lý dự án.

## 1. Thuật ngữ cơ bản

| Thuật ngữ | Giải thích đơn giản | Trong SportSync |
| --- | --- | --- |
| **Monorepo** | Một kho mã nguồn (repository) chứa nhiều ứng dụng | `apps/backend` và `apps/frontend` nằm chung một repo |
| **Frontend** | Phần chạy trên trình duyệt người dùng (giao diện) | React + TypeScript + Vite, chạy trên Vercel |
| **Backend** | Phần chạy trên máy chủ, xử lý logic và dữ liệu | Hono + TypeScript, chạy trên Cloudflare Worker (và Node khi dev) |
| **API** | "Cửa giao tiếp" giữa frontend và backend: gửi yêu cầu, nhận dữ liệu | 123 route trong `apps/backend/src/modules/**/*.routes.ts` |
| **Endpoint** | Một địa chỉ cụ thể của API (method + đường dẫn) | Ví dụ `GET /wallets/me` |
| **JSON** | Định dạng dữ liệu dạng chữ dễ đọc mà web dùng để trao đổi | Mọi API trả JSON; lỗi dạng `{ "error": "..." }` |
| **HTTP method** | Loại hành động của yêu cầu: `GET` đọc, `POST` tạo/gửi, `PATCH`/`PUT` sửa, `DELETE` xoá | Xem [05](./05-api-xac-thuc-va-phan-quyen.md) |
| **Status code** | Mã số cho biết kết quả: 2xx thành công, 4xx lỗi phía người dùng, 5xx lỗi hệ thống | 401 chưa đăng nhập, 403 không có quyền, 409 xung đột, 503 bảo trì/dịch vụ chưa cấu hình |
| **Middleware** | Lớp xử lý chen ngang mọi request trước khi tới nghiệp vụ | Kiểm tra CORS, bảo trì, đăng nhập, Origin tin cậy |
| **CORS** | Cơ chế trình duyệt giới hạn trang web ở tên miền này gọi API ở tên miền khác | Backend chỉ cho phép đúng origin frontend tương ứng |
| **CSRF** | Kiểu tấn công lợi dụng trình duyệt người dùng đã đăng nhập để gửi lệnh thay đổi dữ liệu | Backend chặn bằng cách kiểm tra header `Origin` (`trusted-origin`) |
| **Cookie** | Mẩu dữ liệu nhỏ trình duyệt lưu và tự gửi kèm mỗi request tới cùng tên miền | Cookie phiên `sportsync_session` |
| **Phiên đăng nhập (session)** | Trạng thái "đã đăng nhập" của người dùng sau khi đăng nhập | Cookie có chữ ký, hạn 7 ngày |
| **Stateless session** | Server không lưu danh sách phiên; chỉ kiểm tra chữ ký trong cookie | Muốn thu hồi mọi phiên phải đổi `auth_version` (đổi mật khẩu) hoặc khoá tài khoản |
| **HMAC / chữ ký số** | Cách xác nhận dữ liệu không bị giả mạo bằng khoá bí mật | Ký cookie phiên, ký webhook PayOS, ký mã QR điểm danh |
| **JWT** | Chuẩn token chứa thông tin người dùng có chữ ký (SportSync **không** dùng JWT cho đăng nhập) | Chỉ dùng JWT nội bộ để gọi Firebase |
| **Hash mật khẩu (bcrypt)** | Biến mật khẩu thành chuỗi một chiều không thể dịch ngược | Cost 12; không ai (kể cả admin) đọc được mật khẩu gốc |
| **Xác thực (authentication)** | Kiểm tra "bạn là ai" | Đăng nhập |
| **Phân quyền (authorization)** | Kiểm tra "bạn được làm gì" | 3 vai trò `PLAYER`, `VENUE_OWNER`, `ADMIN`, kiểm tra quyền sở hữu dữ liệu |
| **Zod** | Thư viện kiểm tra dữ liệu đầu vào theo khuôn mẫu | Mọi body/query/param được kiểm tra trước khi xử lý |
| **ORM (Drizzle)** | Lớp giúp làm việc với cơ sở dữ liệu bằng code thay vì viết SQL tay | Định nghĩa 32 bảng trong `src/db/schema` |
| **PostgreSQL** | Hệ quản trị cơ sở dữ liệu quan hệ | Chạy trên nền tảng Neon (serverless) |
| **Neon** | Dịch vụ PostgreSQL đám mây, có tính năng branch (nhánh dữ liệu) | Nơi lưu toàn bộ dữ liệu |
| **Serverless** | Chạy trên hạ tầng đám mây tự co giãn, không quản lý máy chủ | Cloudflare Worker và Neon |
| **Cloudflare Worker** | Môi trường chạy code JavaScript không cần máy chủ, có cron | Nơi chạy backend production/staging |
| **Migration** | File thay đổi cấu trúc cơ sở dữ liệu (thêm bảng/cột...) | `src/db/migrations/*.sql`, chạy tự động khi deploy |
| **Seed** | Dữ liệu mẫu/khởi tạo ban đầu | 3 tài khoản mẫu, 3 môn, cài đặt, 3 cụm sân mẫu |
| **Transaction** | Nhóm thao tác DB "được ăn cả, ngã về không" | Đặt sân, thanh toán, hoàn tiền, tạo tài khoản |
| **Khoá dòng (row lock / FOR UPDATE)** | Giữ dòng dữ liệu để người khác không sửa cùng lúc | Chống 2 người đặt cùng một slot |
| **Idempotent** | Chạy lại nhiều lần vẫn cho cùng kết quả, không nhân đôi | Seed, xử lý webhook (chống trùng `event_key`), nạp tiền |
| **Unique index** | Ràng buộc DB cấm trùng giá trị | Một slot chỉ có 1 booking hiệu lực |
| **Biến môi trường (env)** | Tham số cấu hình truyền vào ứng dụng khi chạy, không nằm trong code | `DATABASE_URL`, `AUTH_SECRET`, `VITE_API_URL`... |
| **Secret** | Biến môi trường chứa thông tin bí mật | Khoá PayOS, private key Firebase, `CLOUDINARY_URL` |
| **Build** | Bước biên dịch/đóng gói mã nguồn thành bản chạy được | Backend `tsc` → `dist/`; Frontend `vite build` → `dist/` |
| **SPA (Single Page Application)** | Ứng dụng web chỉ tải 1 trang HTML, các trang khác do JavaScript vẽ | Frontend React; server phải fallback mọi đường dẫn về `index.html` |
| **Vite** | Công cụ dev server và build cho frontend | Cổng 5173 khi dev |
| **Tailwind CSS** | Cách viết giao diện bằng class tiện ích ngay trong thẻ HTML/JSX | Tailwind v4 |
| **Proxy** | Chuyển tiếp request từ server này sang server khác | Dev server Vite chuyển `/api` sang backend |
| **Rewrite** | Viết lại đường dẫn ở tầng hosting | Vercel chuyển `/api/*` sang Worker, mọi đường dẫn khác về `/index.html` |
| **CI (Continuous Integration)** | Tự động kiểm tra (lint, test, build) mỗi khi có thay đổi mã | GitHub Actions `ci.yml` |
| **CD (Continuous Deployment)** | Tự động đưa bản đã kiểm tra lên môi trường chạy | Job `deploy-backend`; frontend do Vercel đảm nhiệm |
| **Docker / container** | Đóng gói ứng dụng kèm môi trường chạy để giống nhau mọi nơi | Docker Compose cho local; ảnh Docker đẩy lên GHCR |
| **GHCR** | GitHub Container Registry — kho chứa ảnh Docker | `ghcr.io/specs-module-enosta/sportsync-monorepo-*` |
| **Cron** | Lịch chạy tác vụ tự động định kỳ | Worker: mỗi phút và 00:10 giờ VN mỗi ngày |
| **Webhook** | Cách dịch vụ ngoài (PayOS) chủ động gọi ngược vào backend khi có sự kiện | `POST /payments/payos/webhook` |
| **Rate limit** | Giới hạn số lần gọi API trong một khoảng thời gian | **Chưa có** trong SportSync |
| **FCM / VAPID** | Firebase Cloud Messaging (gửi thông báo đẩy web); VAPID là khoá công khai để trình duyệt đăng ký nhận push | `fcm_device_tokens`, `public/firebase-messaging-sw.js` |
| **Service worker** | Đoạn code chạy nền trong trình duyệt, nhận push khi tab đóng | Hiển thị thông báo nền và mở đúng đường dẫn |
| **Geocode** | Đổi địa chỉ chữ thành toạ độ (latitude/longitude) và ngược lại | Nominatim/OpenStreetMap |
| **Plus Code** | Mã định vị dạng chữ ngắn thay cho toạ độ | Chủ sân có thể nhập Plus Code khi tạo cụm sân |
| **Basis points (bps)** | Đơn vị phần vạn: 100 bps = 1% | Phí dịch vụ 5% = `500` bps |

## 2. Thuật ngữ nghiệp vụ SportSync

| Thuật ngữ | Giải thích |
| --- | --- |
| **Cụm sân (venue)** | Địa điểm của chủ sân, chứa nhiều sân con; có địa chỉ, toạ độ, giờ mở cửa, ảnh bìa |
| **Sân con (court)** | Từng sân trong cụm (ví dụ "Sân 5 người A"), gắn một môn và các loại đội hình |
| **Khung giờ (slot)** | Một khoảng thời gian cụ thể của sân con có giá; có thể bị khoá thủ công |
| **Lịch tuần (court schedule)** | Cấu hình để hệ thống tự sinh slot theo tuần và tự sinh mỗi ngày lúc 00:10 |
| **Đặt sân trực tiếp (DIRECT)** | Người chơi tự giữ slot không qua trận đấu; hệ thống xác nhận ngay nhưng chưa thu tiền online |
| **Đặt sân theo trận (MATCH)** | Slot gắn với một trận/đội; cần chủ sân duyệt và người chơi trả cọc |
| **Khách (GUEST)** | Loại booking cho khách lẻ do chủ sân nhập; hiện chỉ còn dữ liệu cũ, không còn chức năng tạo mới |
| **Trận/Đội (match room)** | Phòng trận đấu do chủ kèo tạo, có người tham gia, thanh toán, điểm danh, đánh giá, chat |
| **Chủ kèo (host)** | Người tạo trận, chiếm 1 chỗ với trạng thái `HOST`, trả cọc/quyết toán, tạo QR điểm danh |
| **Cọc (deposit)** | Khoản tiền ban đầu mỗi người tham gia trả để giữ chỗ |
| **Quyết toán (settlement)** | Khoản chủ kèo trả thêm khi tiền cọc chưa đủ tiền sân |
| **Cutoff** | Hạn chót để tham gia/rút lui/huỷ trận và để chủ sân duyệt booking, tính trước giờ bắt đầu |
| **Hold** | Trạng thái giữ chỗ tạm thời của người vừa bấm tham gia, hết hạn nếu không thanh toán |
| **Waitlist** | Danh sách chờ khi trận đã đủ người; có thứ tự và có thể rời/bị xoá |
| **Hoàn tiền (refund)** | Trả lại tiền đã trả khi trận không thành hoặc người rút lui; **chỉ cộng vào ví nội bộ** |
| **Ví (wallet)** | Ví điện tử nội bộ của tài khoản (trừ ADMIN), dùng để nạp tiền, trả cọc/quyết toán, nhận hoàn tiền |
| **Nạp tiền (top-up)** | Tạo lệnh thanh toán PayOS để cộng tiền vào ví, tối thiểu 10.000, tối đa 10.000.000 VND |
| **Đối soát doanh thu (reconciliation)** | Bảng kê nửa tháng giữa chủ sân và nền tảng; phí dịch vụ 5%; chủ sân xác nhận hoặc khiếu nại |
| **Trust Score** | Điểm uy tín 0–100 của người chơi (mặc định 85), thay đổi theo sự kiện và có thể kháng nghị |
| **SOS** | Yêu cầu đăng tìm người chơi gấp cho một trận, có số người cần và bán kính |
| **Điểm danh QR** | Chủ kèo tạo mã QR hết hạn 15 phút; thành viên quét để ghi nhận có mặt |
| **Bảo trì (maintenance)** | Chế độ admin bật theo khung giờ để tạm chặn API (trừ các đường thiết yếu) |

## 3. Câu hỏi thường gặp (FAQ)

### Về sản phẩm

**H: Khách chưa đăng nhập làm được gì?**
Xem trang chủ, sân, bản đồ, đội đang mở, tin SOS, bảng giá, trang pháp lý, đăng ký/đăng nhập. Muốn đặt sân, tham gia đội, nạp ví thì phải đăng nhập.

**H: Chủ sân mới tạo cụm sân có cần admin duyệt không?**
Không. Cụm sân mới tạo **tự động `ACTIVE`** (mã ghi rõ "Auto-approved on registration"). Admin chỉ đình chỉ (`INACTIVE`) hoặc khôi phục sân. Trạng thái `PENDING_REVIEW` chỉ còn với dữ liệu cũ.

**H: Người chơi đặt sân trực tiếp xong thì thanh toán thế nào?**
Hiện tại đặt trực tiếp **chưa thu tiền online**: booking `CONFIRMED`, `paymentStatus = UNCOLLECTED`. Chủ sân liên hệ thu và có thể ghi nhận thủ công (tiền mặt/chuyển khoản) trong trang chi tiết lượt đặt; đó chỉ là ghi nhận, hệ thống không thu hộ.

**H: Trận đấu bị huỷ khi nào?**
Khi chủ kèo huỷ trước cutoff, khi admin huỷ, khi chủ sân từ chối/không duyệt booking, khi không đủ số người đã trả tiền tối thiểu lúc chốt, hoặc khi hết hạn giữ chỗ/quyết toán. Mỗi trường hợp hoàn tiền theo số tiền đã trả vào ví.

**H: Ai đang giữ tiền thanh toán của người chơi?**
Tiền cọc/quyết toán trận đi qua tài khoản PayOS của nền tảng; tiền sau đó nằm trong hệ thống dưới dạng ví/hoàn tiền nội bộ. Bảng kê doanh thu chủ sân chỉ là đối soát số liệu (phí dịch vụ 5%), không tự động chuyển tiền cho chủ sân. Cần thống nhất quy trình thanh toán ngoài hệ thống giữa nền tảng và chủ sân.

**H: Vì sao đổi mật khẩu xong bị đăng xuất?**
Đổi mật khẩu làm tăng `auth_version` nên mọi phiên cũ (kể cả trên thiết bị khác) mất hiệu lực; đây là hành vi cố ý để bảo mật.

**H: Quên mật khẩu thì làm sao?**
Hiện **chưa có** chức năng tự khôi phục; hai trang quên/đặt lại mật khẩu mới chỉ có giao diện. Tạm thời phải liên hệ quản trị viên/đội kỹ thuật (lưu ý admin chưa có công cụ đặt lại mật khẩu trong giao diện quản trị).

**H: Chủ sân đổi giờ mở cửa thì các booking đã đặt có bị huỷ không?**
Không. Thay đổi giờ chỉ áp dụng cho lịch/khung giờ mới; booking đã có không bị huỷ.

**H: Có ứng dụng điện thoại không?**
Hiện là ứng dụng web (chạy trên trình duyệt di động); thông báo đẩy qua trình duyệt (PWA/service worker) chứ chưa có app native trên App Store/Google Play.

**H: Tại sao tôi không thấy sân của mình trên bản đồ?**
Sân phải `ACTIVE`, không bị đình chỉ, có toạ độ (hệ thống tự geocode khi lưu địa chỉ, hoặc chủ sân ghim thủ công/Plus Code). Bộ lọc "Sân trống hôm nay" chỉ hiện sân có slot trống trong ngày.

### Về kỹ thuật / vận hành

**H: Hệ thống chạy ở đâu?**
Frontend trên Vercel, backend trên Cloudflare Workers (2 môi trường staging/production), dữ liệu trên Neon PostgreSQL. Xem [01](./01-tong-quan-he-thong.md) và [07](./07-trien-khai-van-hanh-ci-cd.md).

**H: Muốn đưa tính năng mới lên thì làm sao?**
Code được merge vào `staging` để thử (tự deploy backend staging, Vercel deploy frontend staging); ổn định thì merge vào `develop` (coi là production). Khi backend thay đổi, CI tự chạy migration + seed + deploy Worker. Frontend do Vercel tự build từ nhánh tương ứng.

**H: Deploy mất bao lâu? Có ảnh hưởng người dùng không?**
CI backend thường vài phút (cài dependency, test, build, migrate, deploy, chờ `/health/ready`). Trong lúc deploy có thể có vài giây phiên bản cũ/mới cùng phục vụ; migration chạy trước khi Worker mới lên nên phải tương thích ngược.

**H: Nếu deploy lỗi thì sao?**
Smoke test fail → job đỏ và báo cho team; có thể rollback Worker/Vercel về bản trước, nhưng **không rollback được migration DB** (phải viết migration mới để sửa). Xem mục 7.3 tài liệu 07.

**H: Vì sao thông báo đẩy đến chậm?**
Push do cron mỗi phút gửi (tối đa 50 thông báo/lần) hoặc được kích hoạt ngay sau một số thao tác. Thông báo trong app (chuông) xuất hiện ngay. Nếu Firebase chưa cấu hình hoặc người dùng chưa bật quyền thông báo trên trình duyệt thì không có push.

**H: Local chạy backend mà cron không chạy?**
Đúng — cron chỉ có trên Cloudflare Worker. Chạy local bằng Node/Docker sẽ không tự chốt trận, gửi push hay sinh slot. Test tự động đã bao phủ các hàm này một phần.

**H: Tôi muốn xem dữ liệu trực tiếp trong database thì sao?**
Cần tài khoản Neon và chuỗi kết nối (không chia sẻ trong tài liệu). Chỉ nên đọc (SELECT) trên môi trường thật; mọi thay đổi dữ liệu nên qua API hoặc quy trình có kiểm duyệt. Không bao giờ chạy seed/migration thủ công khi chưa xác nhận đúng database.

**H: Tại sao có 3 tài khoản `@sportsync.dev` trên production?**
Vì pipeline deploy chạy `npm run db:seed`, trong đó có seed tài khoản/sân mẫu. Đây là điểm rủi ro đã nêu ở [08](./08-kiem-thu-chat-luong-va-rui-ro.md) — nên tách seed trước khi dùng chính thức.
