# ACC-01 — Đăng ký, đăng nhập, phiên & đăng xuất

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Tài khoản & Truy cập](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | Khách, Người chơi (`PLAYER`), Chủ sân (`VENUE_OWNER`), Quản trị viên (`ADMIN`) đăng nhập |
| Lối vào UI | `/dang-ky`, `/dang-nhap`, `/doi-mat-khau`; các trang `/chu-san-*` chuyển hướng onboarding |
| API chính | `POST /users/signUp`, `POST /users/signIn`, `POST /users/signOut`, `GET /users/me`, `GET /users/:id` |
| Dữ liệu | `users`, `wallets`, `notifications` |
| Phụ thuộc ngoài | Không (bcryptjs chạy nội bộ) |

## 1. What

Cung cấp đăng ký tài khoản công khai cho `PLAYER`/`VENUE_OWNER`, đăng nhập bằng **username hoặc email hoặc số điện thoại** kèm mật khẩu, duy trì phiên bằng cookie ký HMAC, đăng xuất và lấy thông tin người dùng hiện tại. Đăng ký thành công tạo đồng thời tài khoản, ví cá nhân và thông báo chào mừng. `[VERIFIED]`

## 2. Why

- Tạo danh tính ổn định để phân quyền, theo dõi trận, ví, uy tín và địa chỉ liên hệ. `[VERIFIED]`
- Chuẩn hóa định danh Việt Nam ngay từ đầu (username dùng cho URL/mention, SĐT di động VN chuẩn hóa) và đảm bảo mọi tài khoản có ví sẵn sàng giao dịch. `[INFERRED]`
- Tài khoản mới `ACTIVE` ngay giúp onboarding chủ sân không bị chặn bởi bước duyệt pháp lý chưa tồn tại. `[VERIFIED]`

## 3. Who

| Vai trò | Được phép | Ghi chú |
| --- | --- | --- |
| Khách | Đăng ký (`PLAYER`/`VENUE_OWNER`), đăng nhập | Không thể tự đăng ký `ADMIN` |
| `PLAYER` / `VENUE_OWNER` / `ADMIN` | Đăng nhập, đăng xuất, xem `/users/me` | `LOCKED` hoặc không `ACTIVE/Active` bị từ chối |
| Người dùng hiện tại / `ADMIN` | `GET /users/:id` | Trả `{ id, reputation_score }`; người khác nhận 403 |

## 4. When

- Đăng ký khi khách muốn đặt sân, tạo đội, dùng ví hoặc trở thành chủ sân; chủ sân có thể vào `/chu-san-*` → chuyển hướng `/dang-ky?role=VENUE_OWNER` (theo UI). `[VERIFIED]`
- Đăng nhập trước mọi API cần `requireAuth` (đặt sân, ví, trận, chat, quản trị). `[VERIFIED]`
- Phiên hết hạn sau 7 ngày hoặc khi `authVersion` thay đổi (đổi mật khẩu) hoặc tài khoản bị khóa. `[VERIFIED]`

## 5. UX/Usage

- `/dang-ky`: nhập họ tên hiển thị (tùy chọn), username, email (tùy chọn), SĐT VN, mật khẩu, chọn vai trò; gọi `signUp` lưu sessionStorage vai trò (chỉ cache UI, server kiểm tra lại). `[VERIFIED]`
- `/dang-nhap`: nhập một ô định danh (username/SĐT/email) + mật khẩu; API nhận `identifier` hoặc `email` (tương thích ngược).
- Sau đăng nhập, frontend chuyển về luồng trước đó qua query `next` (ví dụ khi bị guard chuyển hướng) hoặc dashboard theo vai trò. `[VERIFIED]`
- `/users/me` trả `{ id, role, email, username, phone }`; không trả `password_hash`. `[VERIFIED]`
- Không có trang đăng xuất riêng trong registry; nút đăng xuất gọi `signOut()` từ `auth-api.ts` và xóa cache vai trò. `[VERIFIED]`

## 6. Business Rules

1. `username`: lowercase, regex `^[a-z][a-z0-9_]{2,29}$` (3–30 ký tự, bắt đầu bằng chữ cái). `[VERIFIED]`
2. `phone`: chuẩn hóa (bỏ khoảng trắng/dấu) rồi phải khớp `^0[35789]\d{8}$` — số di động Việt Nam 10 chữ số. `[VERIFIED]`
3. `password`: tối thiểu 8 ký tự, tối đa 72 byte UTF-8; băm bcrypt cost 12. `[VERIFIED]`
4. `email` tùy chọn; rỗng được coi là không gửi; lowercase, tối đa 255 ký tự; unique cùng username/phone — trùng bất kỳ trường nào trả 409. `[VERIFIED]`
5. `role` mặc định `PLAYER`, chỉ nhận `PLAYER` hoặc `VENUE_OWNER`. `[VERIFIED]`
6. Đăng ký ghi `users(status="ACTIVE")` + `wallets(PERSONAL)` + `notifications(ACCOUNT_REGISTERED)` trong **một transaction**; nếu username/email/phone trùng thì rollback toàn bộ. `[VERIFIED]`
7. Đăng nhập tìm theo username/email/phone (lowercase/chuẩn hóa); sai định danh/mật khẩu hoặc tài khoản không hoạt động đều trả **401** với thông điệp chung `"Tên đăng nhập, số điện thoại hoặc mật khẩu không đúng."`. `[VERIFIED]`
8. Cookie `sportsync_session`: signed HMAC SHA-256 bằng `AUTH_SECRET` (bắt buộc ≥32 ký tự, thiếu → 503), giá trị `userId.authVersion.expiresAt`, `httpOnly`, `path=/`, `maxAge=7 ngày`; HTTPS dùng `SameSite=None; Secure`, HTTP dùng `SameSite=Lax`. `[VERIFIED]`
9. `requireAuth` kiểm tra chữ ký, hạn, `authVersion` khớp DB, user tồn tại và trạng thái `ACTIVE`/`Active`; thiếu secret hoặc DB → 503. `[VERIFIED]`
10. `GET /users/me` chỉ cần `requireAuth` (không cần trusted origin vì là GET). `[VERIFIED]`
11. `GET /users/:id` chỉ cho chính chủ hoặc `ADMIN`; trả `id` + `reputation_score`. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
sequenceDiagram
  participant U as Người dùng
  participant FE as Frontend
  participant API as Backend /users
  participant DB as PostgreSQL
  U->>FE: Nhập form đăng ký
  FE->>API: POST /users/signUp (Origin hợp lệ)
  API->>DB: Transaction: users + wallets + notification
  DB-->>API: user ACTIVE
  API-->>FE: 201 { user } + Set-Cookie sportsync_session (HMAC)
  FE->>API: GET /users/me (cookie)
  API->>DB: Kiểm tra signature, hạn, authVersion, status
  API-->>FE: { user }
  U->>FE: Đăng xuất
  FE->>API: POST /users/signOut
  API-->>FE: 200 { message } + xóa cookie
```

Đăng nhập tương tự nhưng không tạo bản ghi; nhánh lỗi trả 400 (validation), 401 (sai thông tin), 403 (Origin không tin cậy), 409 (trùng định danh), 503 (thiếu cấu hình/DB). `[VERIFIED]`

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/system/auth/auth.routes.ts](../../../../apps/backend/src/modules/system/auth/auth.routes.ts) | Khai báo 4 route auth + middleware trusted origin | `[VERIFIED]` |
| [apps/backend/src/modules/system/auth/auth.schema.ts](../../../../apps/backend/src/modules/system/auth/auth.schema.ts) | Zod schema signUp/signIn/changePassword | `[VERIFIED]` |
| [apps/backend/src/modules/system/auth/auth.controller.ts](../../../../apps/backend/src/modules/system/auth/auth.controller.ts) | Xử lý request, set/xóa cookie, mã lỗi | `[VERIFIED]` |
| [apps/backend/src/modules/system/auth/auth.service.ts](../../../../apps/backend/src/modules/system/auth/auth.service.ts) | Session value, kiểm tra secret, xác thực, đổi mật khẩu | `[VERIFIED]` |
| [apps/backend/src/modules/system/auth/auth.repository.ts](../../../../apps/backend/src/modules/system/auth/auth.repository.ts) | Tạo account + ví + notification trong transaction; tìm theo định danh | `[VERIFIED]` |
| [apps/backend/src/middlewares/auth.ts](../../../../apps/backend/src/middlewares/auth.ts) | `requireAuth`, `optionalAuth` | `[VERIFIED]` |
| [apps/backend/src/modules/system/users/users.routes.ts](../../../../apps/backend/src/modules/system/users/users.routes.ts) | `/users/me`, `/users/:id` | `[VERIFIED]` |
| [apps/frontend/src/lib/auth-api.ts](../../../../apps/frontend/src/lib/auth-api.ts) | Client signUp/signIn/signOut/currentUser | `[VERIFIED]` |
| [apps/frontend/src/pages/public/SignUp.tsx](../../../../apps/frontend/src/pages/public/SignUp.tsx), [SignIn.tsx](../../../../apps/frontend/src/pages/public/SignIn.tsx) | Form đăng ký/đăng nhập | `[VERIFIED]` |

Giải thích ngắn: controller sử dụng chung `setSessionCookie`; repository dùng `onConflictDoNothing().returning()` để phát hiện trùng định danh mà không ném lỗi DB ra ngoài. `withDb` mở connection theo từng request và đóng sau khi xong. `[VERIFIED]`

## 9. Data Model / Information Flow

| Bảng | Trường/chỉ mục liên quan | Vai trò |
| --- | --- | --- |
| `users` | `id`, `username` (unique), `email` (unique, nullable), `phone` (unique), `password_hash`, `auth_version`, `role`, `status`, `display_name`, `reputation_score` | Tài khoản; `auth_version` tăng khi đổi mật khẩu |
| `wallets` | `user_id` (unique, FK users), `wallet_type = PERSONAL`, `balance` | Tạo cùng lúc đăng ký |
| `notifications` | `user_id`, `type = ACCOUNT_REGISTERED`, `target_url` theo vai trò | Thông báo chào mừng trong app |

Luồng cookie: client (trình duyệt) lưu cookie `httpOnly`; mọi request gửi kèm `credentials: "include"` ở frontend; backend ký/giải ký bằng `AUTH_SECRET`. `[VERIFIED]`

## 10. API / Events / Integrations

| Method & đường dẫn | Auth / điều kiện | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `POST /users/signUp` | Trusted origin | `{ username, phone, password, role?, email?, displayName? }` → `201 { user }` + cookie | 400/409/503 |
| `POST /users/signIn` | Trusted origin | `{ identifier?, email?, password }` → `{ user }` + cookie | 400/401/503 |
| `POST /users/signOut` | Trusted origin | Xóa cookie → `{ message }` | Không yêu cầu đăng nhập |
| `GET /users/me` | `requireAuth` | `{ user }` từ context | Không trả hash |
| `GET /users/:id` | `requireAuth`, chính chủ hoặc ADMIN | `{ id, reputation_score }` | 403/404 |
| Event `ACCOUNT_REGISTERED` | Tạo trong cùng transaction đăng ký | Notification → push FCM qua cron/dispatch | Xem [NP-01](../notifications-platform/np-01-notification-center-fcm.md) |

Không có tích hợp dịch vụ ngoài trong luồng đăng ký/đăng nhập. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Body không phải JSON/không parse được → 400 `"Validation failed"`. `[VERIFIED]`
- Thiếu `AUTH_SECRET` hoặc ngắn hơn 32 ký tự → `AppError 503 "Authentication is not configured"`. `[VERIFIED]`
- `DATABASE_URL` thiếu → `withDb` ném lỗi 503 `"Database not configured"` (theo middleware/client; xem OI-01). `[VERIFIED]`
- Tên đăng nhập/email/SĐT trùng → 409 với thông điệp tiếng Việt; transaction không để lại user/ví mồ côi. `[VERIFIED]`
- SĐT có khoảng trắng/định dạng lạ được `normalizePhone` xử lý trước khi validate; không khớp regex → 400. `[VERIFIED]`
- User `LOCKED` (hoặc status khác ACTIVE/Active): `signIn` trả 401 chung; cookie cũ bị `requireAuth` từ chối dù còn hạn. `[VERIFIED]`
- Request đổi mật khẩu làm tăng `authVersion`: mọi cookie cũ trên thiết bị khác bị vô hiệu hóa. `[VERIFIED]`
- Mất kết nối/DB lỗi khi `requireAuth` → ném lỗi 500/503 tùy lớp; UI hiển thị lỗi chung. `[NOT VERIFIED]` (chưa test lỗi DB runtime)
- Không có rate limit/CAPTCHA/lockout: có thể thử mật khẩu không giới hạn. `[VERIFIED]` (vắng mặt trong mã, tài liệu 08 xác nhận)

## 12. Dependencies / Impact

- **Phụ thuộc**: `withDb` (Neon), schema `users`/`wallets`/`notifications`, `AUTH_SECRET`, `CORS_ALLOWED_ORIGIN`, middleware maintenance.
- **Bị phụ thuộc bởi**: mọi miền (requireAuth/optionalAuth), [ACC-02](./acc-02-password-account-security.md) (authVersion), [ACC-03](./acc-03-player-profile-skills-dashboard.md), [AD-01](../administration/ad-01-admin-overview-players-teams.md) (khóa tài khoản).
- **Tác động khi đổi**: đổi cấu trúc session/cookie ảnh hưởng toàn bộ frontend/backend; đổi schema `users` ảnh hưởng migration/seed và mọi truy vấn hiển thị tên người dùng.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/app.test.mjs](../../../../apps/backend/test/app.test.mjs) | Hono app cơ bản, health, 404, lỗi | Có trong bộ 24 test |
| [apps/backend/test/account-venue-completion.test.mjs](../../../../apps/backend/test/account-venue-completion.test.mjs) | Đăng ký username/SĐT, validate schema, giờ mở cửa, tạo sân ban đầu | Có trong bộ 24 test |
| [apps/backend/test/features-completion.test.mjs](../../../../apps/backend/test/features-completion.test.mjs) | Các luồng bổ sung bao gồm auth/profile (theo tên file) | Có trong bộ 24 test |
| Đọc mã controller/service/repository | Đối chiếu rules cookie, validation, transaction | Đã làm trong đợt này |
| Kiểm thử trình duyệt thật với cookie cross-origin staging/production | Set-Cookie SameSite=None/Secure qua Vercel → Worker | `[NOT VERIFIED]` — chưa chạy |

Lệnh kiểm tra dự án: `npm test` trong `apps/backend` (build rồi `node --test test/*.test.mjs`); frontend `npm run lint`, `npm run typecheck`, `npm run build`. Trong đợt tài liệu này không chạy lại bộ test vì không sửa mã. `[DOCUMENTED]`

## 14. Limitations / Future

- Không có quên/đặt lại mật khẩu, xác thực email/SĐT, 2FA, xóa tài khoản, rate limit — xem [ACC-02](./acc-02-password-account-security.md) và tài liệu 08. `[VERIFIED]`
- `apps/backend/docs/match-payment.md` còn mô tả cũ: `signUp` chỉ nhận `{email,password,role}` và `signIn` chỉ `{email,password}` — **mâu thuẫn** với schema hiện tại (username + SĐT VN bắt buộc, email tùy chọn; signIn nhận `identifier`). `[VERIFIED]` (đã đối chiếu cả hai tệp)
- Không có API logout-all; đổi mật khẩu là cách duy nhất hủy mọi phiên hiện có. `[VERIFIED]`
- Tài khoản `ADMIN` không tạo được qua đăng ký công khai; chỉ có seed hoặc thao tác DB. `[VERIFIED]`

## 15. References

- Mã: [auth module](../../../../apps/backend/src/modules/system/auth/auth.routes.ts), [middleware auth](../../../../apps/backend/src/middlewares/auth.ts), [users module](../../../../apps/backend/src/modules/system/users/users.routes.ts), [client auth-api](../../../../apps/frontend/src/lib/auth-api.ts).
- Tính năng liên quan: [ACC-02](./acc-02-password-account-security.md), [ACC-03](./acc-03-player-profile-skills-dashboard.md), [NP-01](../notifications-platform/np-01-notification-center-fcm.md), [OI-01](../operations-integrations/oi-01-platform-runtime-guards-cron.md).
- Tài liệu: [05-api-xac-thuc-va-phan-quyen.md](../../../technical/05-api-xac-thuc-va-phan-quyen.md), [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md), [08-kiem-thu-chat-luong-va-rui-ro.md](../../../technical/08-kiem-thu-chat-luong-va-rui-ro.md), [match-payment.md](../../../../apps/backend/docs/match-payment.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Đăng ký cần username + SĐT VN + mật khẩu; email tùy chọn; chỉ PLAYER/VENUE_OWNER | `auth.schema.ts`, `auth.phone.ts` | Verified | 2026-12-30 |
| Đăng ký tạo user + ví + thông báo trong một transaction | `auth.repository.ts` | Verified | 2026-12-30 |
| Phiên là cookie ký HMAC 7 ngày, gắn `authVersion` | `auth.service.ts`, `auth.controller.ts` | Verified | 2026-12-30 |
| Tài khoản bị khóa không đăng nhập và phiên cũ bị chặn | `auth.service.ts`, `middlewares/auth.ts`, `admin.repository.ts` | Verified | 2026-12-30 |
| Tài liệu `match-payment.md` mô tả signUp chỉ email/password/role là lỗi thời | Đối chiếu `auth.schema.ts` vs `apps/backend/docs/match-payment.md` | Verified (contradiction) | 2026-12-30 |
| Cookie hoạt động đúng xuyên domain trên môi trường thật | Chưa chạy staging/production | Not Verified | 2026-12-30 |
