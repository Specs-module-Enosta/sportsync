# Tổng quan miền: Tài khoản & Truy cập (`accounts-access`)

## 1. Phạm vi

Miền này quản lý danh tính người dùng, phiên đăng nhập, bảo mật mật khẩu, hồ sơ người chơi, trình độ thể thao và các màn hình tổng quan cá nhân của người chơi. Việc xác thực dùng chung cho cả 3 vai trò `PLAYER`, `VENUE_OWNER`, `ADMIN`; hồ sơ chi tiết và trình độ chỉ mở cho `PLAYER`.

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| ACC-01 | Đăng ký, đăng nhập, phiên & đăng xuất | Implemented | [acc-01-authentication-sessions.md](./acc-01-authentication-sessions.md) |
| ACC-02 | Quản lý mật khẩu & bảo mật tài khoản | Partially Implemented | [acc-02-password-account-security.md](./acc-02-password-account-security.md) |
| ACC-03 | Hồ sơ người chơi, trình độ & không gian cá nhân | Implemented | [acc-03-player-profile-skills-dashboard.md](./acc-03-player-profile-skills-dashboard.md) |

## 3. Vai trò & quyền truy cập

- **Khách**: đăng ký (`PLAYER` hoặc `VENUE_OWNER`), đăng nhập; xem trang quên/đặt lại mật khẩu nhưng đây là UI tĩnh chưa nối API.
- **Người chơi (`PLAYER`)**: dùng toàn bộ hồ sơ, trình độ, tổng quan, đội của tôi, lịch sử ghép trận, đặt sân của tôi.
- **Chủ sân (`VENUE_OWNER`)**: dùng đăng nhập/đổi mật khẩu; hồ sơ chủ sân nằm ở miền [Vận hành chủ sân](../venue-owner/overview.md).
- **Quản trị viên (`ADMIN`)**: không tự đăng ký qua public; dùng đăng nhập, xem chi tiết người dùng hạn chế qua `GET /users/:id`.
- **Tài khoản bị khóa (`LOCKED`)**: đăng nhập bị từ chối; phiên hiện có bị vô hiệu hóa khi middleware kiểm tra trạng thái.

## 4. Thành phần & ràng buộc chung

- Phiên là cookie ký HMAC `sportsync_session` chứa `userId.authVersion.expiresAt`, sống 7 ngày; `authVersion` tăng khi đổi mật khẩu để hủy phiên cũ.
- Mật khẩu băm bcrypt cost 12; tối thiểu 8 ký tự, tối đa 72 byte.
- Mọi mutation xác thực yêu cầu `requireTrustedOrigin`; CORS chỉ cho phép đúng `CORS_ALLOWED_ORIGIN`.
- Đăng ký tạo đồng thời `users` + `wallets` (PERSONAL) + thông báo `ACCOUNT_REGISTERED` trong một transaction.
- Không có rate limiting/CAPTCHA/khóa tài khoản tạm thời; không có xác thực email/SĐT thực tế (trang `/xac-thuc-tai-khoan` chỉ là UI tĩnh).

## 5. Phụ thuộc & ảnh hưởng

- Schema chính: `users`, `player_sport_profiles`, `wallets`, `notifications`.
- Dùng bởi mọi miền khác qua `requireAuth`/`optionalAuth` và trạng thái tài khoản.
- Quên/đặt lại mật khẩu: `[NOT IMPLEMENTED]` ở backend, UI có sẵn trang tĩnh — ghi nhận trong [ACC-02](./acc-02-password-account-security.md).

## 6. Nguồn & tài liệu liên quan

- Mã: `apps/backend/src/modules/system/auth/`, `apps/backend/src/modules/system/users/`, `apps/backend/src/middlewares/auth.ts`, `apps/backend/src/modules/player/player/`.
- UI: `apps/frontend/src/pages/public/`, `apps/frontend/src/pages/player/`.
- Tài liệu kỹ thuật: [05-api-xac-thuc-va-phan-quyen.md](../../../technical/05-api-xac-thuc-va-phan-quyen.md), [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md).
