# ACC-02 — Quản lý mật khẩu & bảo mật tài khoản

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Tài khoản & Truy cập](./overview.md) |
| Implementation | Partially Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | Người dùng đã đăng nhập (đổi mật khẩu); khách (quên/đặt lại mật khẩu — chưa có API) |
| Lối vào UI | `/doi-mat-khau`; `/quen-mat-khau`, `/dat-lai-mat-khau` (UI tĩnh) |
| API chính | `POST /users/changePassword` (đã có); không có API forgot/reset |
| Dữ liệu | `users.password_hash`, `users.auth_version` |
| Phụ thuộc ngoài | Không có dịch vụ gửi email/SMS được tích hợp |

## 1. What

- **Đã triển khai**: người dùng đang đăng nhập đổi mật khẩu bằng cách cung cấp mật khẩu hiện tại + mật khẩu mới; mật khẩu mới được băm lại và tăng `auth_version`, sau đó xóa cookie hiện tại (đăng xuất). `[VERIFIED]`
- **Chưa triển khai**: luồng quên mật khẩu/đặt lại mật khẩu qua email/SMS; các trang `/quen-mat-khau` và `/dat-lai-mat-khau` chỉ là giao diện tĩnh, bấm nút điều hướng trực tiếp không gọi API. `[VERIFIED]` `[NOT IMPLEMENTED]`
- Trang `/xac-thuc-tai-khoan` (nhập mã xác thực) cũng chưa có API/backend tương ứng. `[VERIFIED]` `[NOT IMPLEMENTED]`

## 2. Why

- Cho phép người dùng tự bảo vệ tài khoản khi nghi ngờ lộ mật khẩu, đồng thời vô hiệu hóa các phiên cũ trên thiết bị khác. `[VERIFIED]` (cơ chế `authVersion`)
- Luồng quên mật khẩu là nhu cầu vận hành tiêu chuẩn nhưng hiện chưa có hạ tầng email/SMS/token reset; UI tồn tại trước khi backend hoàn thiện. `[INFERRED]` từ mã UI và tài liệu 08.

## 3. Who

| Vai trò | Đổi mật khẩu | Quên/đặt lại mật khẩu |
| --- | --- | --- |
| `PLAYER`, `VENUE_OWNER`, `ADMIN` đã đăng nhập | Được phép (`requireAuth`) | Không áp dụng |
| Khách | Không (401) | UI tĩnh, không có API |

## 4. When

- Đổi mật khẩu khi người dùng chủ động vào `/doi-mat-khau` và gửi form. `[VERIFIED]`
- Quên mật khẩu: không có thời điểm xử lý thực tế vì backend không tồn tại. `[NOT IMPLEMENTED]`

## 5. UX/Usage

- `/doi-mat-khau`: form mật khẩu hiện tại, mật khẩu mới, xác nhận mật khẩu; client gọi `changePassword` → `POST /users/changePassword`; thành công server trả phản hồi đăng xuất và xóa cookie, frontend điều hướng về đăng nhập. `[VERIFIED]` (theo `auth-api.ts`, controller)
- `/quen-mat-khau`: form email, nút “Gửi hướng dẫn” chỉ `navigate("/dat-lai-mat-khau")`; không kiểm tra email, không gọi mạng. `[VERIFIED]`
- `/dat-lai-mat-khau`: form mật khẩu mới tĩnh, không nối API. `[VERIFIED]` (đọc UI)
- `/xac-thuc-tai-khoan`: form mã xác thực tĩnh; không có endpoint verify. `[VERIFIED]` `[NOT IMPLEMENTED]`

## 6. Business Rules

1. `changePasswordSchema`: mật khẩu mới phải khác mật khẩu hiện tại, tối thiểu 8 ký tự, tối đa 72 byte; mật khẩu hiện tại bắt buộc. `[VERIFIED]`
2. Phải xác thực đúng mật khẩu hiện tại (so bcrypt); sai → `400 "Mật khẩu hiện tại không đúng."`. `[VERIFIED]`
3. Cập nhật mật khẩu dùng optimistic lock theo `password_hash` cũ; nếu hash đã đổi đồng thời → `409 "Tài khoản đã thay đổi. Vui lòng đăng nhập lại."`. `[VERIFIED]`
4. Cập nhật đồng thời `auth_version = auth_version + 1`; mọi phiên cũ có `authVersion` cũ bị từ chối ở middleware. `[VERIFIED]`
5. Route đổi mật khẩu yêu cầu `requireAuth` + `requireTrustedOrigin`. `[VERIFIED]`
6. Không lưu mật khẩu dạng rõ; không trả `password_hash` trong response. `[VERIFIED]`
7. Không có yêu cầu độ phức tạp ký tự đặc biệt/hoa/thường ngoài độ dài; không có kiểm tra mật khẩu rò rỉ. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Người dùng nhập mật khẩu hiện tại + mật khẩu mới"] --> B["POST /users/changePassword (cookie + trusted origin)"]
  B --> C{"Schema hợp lệ?"}
  C -- Không --> E400["400 Validation failed"]
  C -- Có --> D{"Đúng mật khẩu hiện tại?"}
  D -- Không --> E400b["400 Mật khẩu hiện tại không đúng"]
  D -- Có --> E["Băm bcrypt, tăng auth_version (optimistic lock)"]
  E --> F{"Hash cũ còn khớp?"}
  F -- Không --> E409["409 Tài khoản đã thay đổi"]
  F -- Có --> G["Xóa cookie phiên hiện tại + trả 200"]
  G --> H["Mọi phiên cũ có auth_version cũ bị từ chối"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/system/auth/auth.routes.ts](../../../../apps/backend/src/modules/system/auth/auth.routes.ts) | Mount `POST /changePassword` | `[VERIFIED]` |
| [apps/backend/src/modules/system/auth/auth.controller.ts](../../../../apps/backend/src/modules/system/auth/auth.controller.ts) | Parse body, gọi service, trả lỗi/signOut | `[VERIFIED]` |
| [apps/backend/src/modules/system/auth/auth.service.ts](../../../../apps/backend/src/modules/system/auth/auth.service.ts) | `changeUserPassword` (verify, hash, replace) | `[VERIFIED]` |
| [apps/backend/src/modules/system/auth/auth.repository.ts](../../../../apps/backend/src/modules/system/auth/auth.repository.ts) | `replacePassword` tăng `authVersion`; `findActiveAuthUserById` | `[VERIFIED]` |
| [apps/backend/src/modules/system/auth/auth.schema.ts](../../../../apps/backend/src/modules/system/auth/auth.schema.ts) | `changePasswordSchema` | `[VERIFIED]` |
| [apps/frontend/src/lib/auth-api.ts](../../../../apps/frontend/src/lib/auth-api.ts) | `changePassword` client | `[VERIFIED]` |
| [apps/frontend/src/pages/public/ChangePassword.tsx](../../../../apps/frontend/src/pages/public/ChangePassword.tsx) | UI đổi mật khẩu | `[VERIFIED]` |
| [apps/frontend/src/pages/public/ForgotPassword.tsx](../../../../apps/frontend/src/pages/public/ForgotPassword.tsx), [ResetPassword.tsx](../../../../apps/frontend/src/pages/public/ResetPassword.tsx), [VerifyAccount.tsx](../../../../apps/frontend/src/pages/public/VerifyAccount.tsx) | UI tĩnh chưa nối API | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường | Vai trò |
| --- | --- | --- |
| `users` | `password_hash` | So khớp bcrypt; điều kiện optimistic lock |
| `users` | `auth_version` (mặc định 0, tăng 1) | Hủy phiên cũ trong cookie |
| `users` | `updated_at` | Cập nhật khi đổi mật khẩu |

Không có bảng/token reset mật khẩu, verification code, email queue hay lịch sử đổi mật khẩu trong schema 32 bảng. `[VERIFIED]`

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `POST /users/changePassword` | Cookie + trusted origin | `{ currentPassword, newPassword }` → `200 { message: "Signed out" }` + xóa cookie | 400 nếu sai schema/mật khẩu hiện tại; 409 nếu xung đột |
| `POST /users/forgotPassword` (không tồn tại) | — | — | `[NOT IMPLEMENTED]` |
| `POST /users/resetPassword` (không tồn tại) | — | — | `[NOT IMPLEMENTED]` |

Không có event/thông báo gửi đi khi đổi mật khẩu. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Mật khẩu mới trùng cũ → 400 theo `changePasswordSchema` refine. `[VERIFIED]`
- Mật khẩu mới > 72 byte (ký tự tiếng Việt/emoji nhiều byte) → 400. `[VERIFIED]`
- Hai request đổi mật khẩu đồng thời: request đầu thắng, request sau nhận 409 do `password_hash` đã đổi. `[VERIFIED]`
- Người dùng bị khóa giữa chừng: `requireAuth` chặn trước khi vào controller. `[VERIFIED]`
- Thiếu `AUTH_SECRET`/mất DB → 503/500 tùy lớp (không có thông báo thân thiện đặc thù). `[NOT VERIFIED]` runtime
- Quên mật khẩu: người dùng có thể bị dẫn qua luồng giả (không email nào được gửi) — rủi ro trải nghiệm. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [ACC-01](./acc-01-authentication-sessions.md) (session, middleware) và schema `users`.
- Khi thay đổi schema/phiên: cập nhật đồng thời `auth.service`, `auth.repository`, `middlewares/auth`, seed accounts.
- Nếu bổ sung reset mật khẩu: cần bảng token, dịch vụ email/SMS, rate limit, cập nhật UI `/quen-mat-khau`, `/dat-lai-mat-khau`, `/xac-thuc-tai-khoan` (đề xuất, chưa làm).

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/app.test.mjs](../../../../apps/backend/test/app.test.mjs) | Khung app/middleware | Có |
| [apps/backend/test/features-completion.test.mjs](../../../../apps/backend/test/features-completion.test.mjs) | Được cho là bao phủ các luồng bổ sung (auth/profile) | Có (chưa chạy lại trong đợt này) |
| Đọc mã route/controller/service/schema | Xác minh rules và optimistic lock | Đã làm |
| Kiểm thử UI quên/đặt lại mật khẩu | Chỉ kiểm tra mã nguồn; không có test E2E | `[NOT VERIFIED]` |

## 14. Limitations / Future

- **Thiếu hoàn toàn backend** cho quên mật khẩu, đặt lại mật khẩu, xác thực tài khoản/email/SMS, gửi lại mã. `[NOT IMPLEMENTED]`
- Không có rate limit cho đổi mật khẩu/đăng nhập; không có thông báo bảo mật khi mật khẩu bị đổi. `[VERIFIED]`
- Không có thu hồi tất cả phiên trừ đổi mật khẩu; không có lịch sử đăng nhập/thiết bị. `[VERIFIED]`
- Đề xuất (chưa phải cam kết): thêm token reset một lần có hạn, email provider, rate limit và thông báo trong ứng dụng khi đổi mật khẩu.

## 15. References

- Mã: [auth.controller.ts](../../../../apps/backend/src/modules/system/auth/auth.controller.ts), [auth.service.ts](../../../../apps/backend/src/modules/system/auth/auth.service.ts), [auth.repository.ts](../../../../apps/backend/src/modules/system/auth/auth.repository.ts), [auth.schema.ts](../../../../apps/backend/src/modules/system/auth/auth.schema.ts).
- UI: [ChangePassword.tsx](../../../../apps/frontend/src/pages/public/ChangePassword.tsx), [ForgotPassword.tsx](../../../../apps/frontend/src/pages/public/ForgotPassword.tsx), [ResetPassword.tsx](../../../../apps/frontend/src/pages/public/ResetPassword.tsx), [VerifyAccount.tsx](../../../../apps/frontend/src/pages/public/VerifyAccount.tsx).
- Tài liệu: [05-api-xac-thuc-va-phan-quyen.md](../../../technical/05-api-xac-thuc-va-phan-quyen.md), [08-kiem-thu-chat-luong-va-rui-ro.md](../../../technical/08-kiem-thu-chat-luong-va-rui-ro.md), [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Đổi mật khẩu yêu cầu mật khẩu hiện tại, bcrypt, tăng authVersion, đăng xuất | `auth.controller.ts`, `auth.service.ts`, `auth.repository.ts` | Verified | 2026-12-30 |
| Trang quên/đặt lại mật khẩu chỉ là UI tĩnh, không có API | `ForgotPassword.tsx`, `ResetPassword.tsx`, danh sách route backend | Verified (not implemented) | 2026-12-30 |
| Không có bảng/token reset mật khẩu | 13 file schema, 32 bảng | Verified | 2026-12-30 |
| Tài liệu 08 ghi nhận thiếu chức năng quên mật khẩu | `08-kiem-thu-chat-luong-va-rui-ro.md` | Documented + Verified | 2026-12-30 |
