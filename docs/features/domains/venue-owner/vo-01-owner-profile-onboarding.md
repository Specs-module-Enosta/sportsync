# VO-01 — Hồ sơ đối tác & onboarding chủ sân

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Vận hành chủ sân](./overview.md) |
| Implementation | Partially Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `VENUE_OWNER` |
| Lối vào UI | `/doi-tac/thong-tin-chu-san`, `/doi-tac/tong-quan`; các trang onboarding `/chu-san-*` (chuyển hướng) |
| API chính | `GET /courts/owner-profile`, `PATCH /courts/owner-profile` |
| Dữ liệu | `users` |
| Phụ thuộc ngoài | Không |

## 1. What

- Chủ sân xem và cập nhật hồ sơ đối tác của chính mình: `displayName`, `phone`, `bio`; API trả thêm `id`, `email`, `username`, `role`, `status`, `createdAt`. `[VERIFIED]`
- Onboarding chủ sân ở frontend hiện chỉ còn các trang giới thiệu/chuyển hướng (`OwnerOnboardingRedirect`, `VenueOwner*`); không có API nộp hồ sơ pháp lý, xác minh giấy tờ hay trạng thái chờ duyệt tài khoản. Tài khoản `VENUE_OWNER` đăng ký công khai là `ACTIVE` ngay. `[VERIFIED]`

## 2. Why

- Cung cấp thông tin liên hệ/hiển thị của chủ sân cho vận hành và đối soát. `[INFERRED]`
- Tách onboarding pháp lý (chưa triển khai) khỏi đăng ký cơ bản để không chặn chủ sân tạo sân ngay. `[VERIFIED]` (self-serve hiện tại)

## 3. Who

| Vai trò | Quyền | Ghi chú |
| --- | --- | --- |
| `VENUE_OWNER` | Xem/sửa hồ sơ của mình | Route `/courts/*` yêu cầu đúng vai trò + trusted origin |
| `PLAYER`, `ADMIN`, khách | Không | 401/403; frontend `OwnerGuard` chặn `/doi-tac/*` |

## 4. When

- Khi chủ sân vào trang thông tin chủ sân để cập nhật tên/SĐT/bio; khi tổng quan đối tác gọi API để hiển thị thông tin. `[VERIFIED]`

## 5. UX/Usage

- `/doi-tac/thong-tin-chu-san`: form họ tên hiển thị, SĐT, giới thiệu; gọi `PATCH /courts/owner-profile`, hiển thị thông báo lưu thành công/thất bại. `[VERIFIED]`
- `/doi-tac/tong-quan`: dùng hồ sơ + danh sách sân/lượt đặt để hiển thị tổng quan đối tác. `[VERIFIED]`
- Các trang `/chu-san-thong-tin-tai-khoan`, `/chu-san-xac-thuc`, `/chu-san-cho-duyet`, `/chu-san-dang-ky-doi-tac` trong registry public chỉ là bước giới thiệu/chuyển hướng sang đăng ký `VENUE_OWNER`, không gọi API xác minh. `[VERIFIED]` `[NOT IMPLEMENTED]` (backend xác minh)

## 6. Business Rules

1. Mọi route `/courts/*` (gồm owner-profile) yêu cầu `requireAuth` + role `VENUE_OWNER` + `requireTrustedOrigin`. `[VERIFIED]`
2. `PATCH /courts/owner-profile` nhận ít nhất một trường trong `displayName` (trim, tối đa 80), `phone` (trim, tối đa 24 ký tự đầu vào, chuẩn hóa rồi phải khớp `^0[35789]\d{8}$`), `bio` (trim, tối đa 500). Không truyền trường nào → 400. `[VERIFIED]`
3. `email`, `username`, `role`, `status` không được sửa qua API này. `[VERIFIED]`
4. `findOwnerProfile` chỉ đọc các trường công khai của user `id` hiện tại; không trả `password_hash`. `[VERIFIED]`
5. Không có ràng buộc unique cho `phone` khi chủ sân cập nhật hồ sơ? — cần lưu ý: cột `phone` trong `users` là unique; xung đột sẽ do DB từ chối (lỗi 500/409 tùy error handler). `[UNKNOWN]` mã lỗi chính xác khi trùng SĐT chưa kiểm chứng bằng test.
6. Không tự động tạo ví hay thay đổi trạng thái tài khoản khi cập nhật hồ sơ. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
sequenceDiagram
  participant O as Chủ sân
  participant FE as /doi-tac/thong-tin-chu-san
  participant API as GET/PATCH /courts/owner-profile
  participant DB as users
  O->>FE: Mở trang hồ sơ
  FE->>API: GET /courts/owner-profile (cookie + Origin)
  API->>DB: SELECT id,email,username,phone,displayName,bio,role,status,createdAt
  API-->>FE: { profile }
  O->>FE: Sửa displayName/phone/bio + Lưu
  FE->>API: PATCH /courts/owner-profile
  API->>API: Zod validate + normalizePhone
  API->>DB: UPDATE users SET ...
  API-->>FE: { profile }
```

Luồng onboarding: trang public `/chu-san-*` → đăng ký với `role=VENUE_OWNER` ([ACC-01](../accounts-access/acc-01-authentication-sessions.md)) → vào `/doi-tac/tong-quan`. Không có bước duyệt hồ sơ. `[VERIFIED]`

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/venue/courts/courts.routes.ts](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts) | Mount `GET/PATCH /owner-profile`; guard role + trusted origin | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.schema.ts](../../../../apps/backend/src/modules/venue/courts/courts.schema.ts) | `updateOwnerProfileSchema` + normalizePhone | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.controller.ts](../../../../apps/backend/src/modules/venue/courts/courts.controller.ts) | Parse request, gọi service, trả lỗi | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.service.ts](../../../../apps/backend/src/modules/venue/courts/courts.service.ts) | `getOwnerProfile`, `updateOwnerProfile` | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.repository.ts](../../../../apps/backend/src/modules/venue/courts/courts.repository.ts) | `findOwnerProfile`, `updateOwnerProfile` | `[VERIFIED]` |
| [apps/frontend/src/pages/partner/PartnerOwnerProfile.tsx](../../../../apps/frontend/src/pages/partner/PartnerOwnerProfile.tsx) | UI hồ sơ chủ sân | `[VERIFIED]` |
| [apps/frontend/src/pages/partner/PartnerOverview.tsx](../../../../apps/frontend/src/pages/partner/PartnerOverview.tsx) | Tổng quan đối tác | `[VERIFIED]` |
| [apps/frontend/src/pages/public/OwnerOnboardingRedirect.tsx](../../../../apps/frontend/src/pages/public/OwnerOnboardingRedirect.tsx) và các file `VenueOwner*.tsx` | Onboarding UI tĩnh/chuyển hướng | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường | Vai trò |
| --- | --- | --- |
| `users` | `id`, `email`, `username`, `phone`, `display_name`, `bio`, `role`, `status`, `created_at` | Hồ sơ chủ sân; `role` cố định `VENUE_OWNER` với route này; `phone` unique |

Không có bảng riêng cho hồ sơ pháp lý đối tác, giấy tờ hay trạng thái xác minh. `[VERIFIED]`

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /courts/owner-profile` | `VENUE_OWNER` | `{}` → `{ profile }` | Không yêu cầu trusted origin (GET) |
| `PATCH /courts/owner-profile` | `VENUE_OWNER` + trusted origin | `{ displayName?, phone?, bio? }` → `{ profile }` | 400 validation; SĐT sai định dạng VN bị từ chối |

Không tạo notification/audit, không gọi dịch vụ ngoài. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Body rỗng hoặc không có trường hợp lệ → 400 `"At least one profile field is required"`/`Validation failed`. `[VERIFIED]`
- SĐT có khoảng trắng/dấu được chuẩn hóa; không phải di động VN → 400. `[VERIFIED]`
- SĐT trùng người dùng khác: unique constraint DB → lỗi không được map thân thiện; `[UNKNOWN]` status chính xác (500/409) trên runtime.
- `bio` rỗng được phép (trim → chuỗi rỗng); giới hạn 500 ký tự. `[VERIFIED]`
- Vai trò khác gọi API → 403 `"Forbidden"`; thiếu phiên → 401. `[VERIFIED]`
- Không có thay đổi `authVersion` khi sửa hồ sơ → phiên giữ nguyên. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [ACC-01](../accounts-access/acc-01-authentication-sessions.md) (phiên, role, cơ chế đăng ký) và schema `users`.
- Hồ sơ này hiển thị trên cụm sân/lượt đặt/đối soát của chủ sân; thay đổi tên/SĐT ảnh hưởng thông báo và hiển thị đối tác ở [VO-06](./vo-06-owner-bookings.md), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md).
- Onboarding `/chu-san-*` phụ thuộc luồng đăng ký public; không ảnh hưởng dữ liệu ngoài.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/account-venue-completion.test.mjs](../../../../apps/backend/test/account-venue-completion.test.mjs) | Luồng hoàn thiện tài khoản/chủ sân (theo tên file) | Có trong bộ 24 test |
| [apps/backend/test/features-completion.test.mjs](../../../../apps/backend/test/features-completion.test.mjs) | Tính năng bổ sung (theo tên file) | Có trong bộ 24 test |
| Đọc mã route/schema/service/repository + UI | Xác minh quy tắc cập nhật | Đã làm |
| Kiểm thử UI onboarding `/chu-san-*` | Chỉ đọc mã nguồn; không có test E2E | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Không có quy trình xác minh/KYC đối tác, giấy tờ, hợp đồng; trạng thái "chờ duyệt" chỉ là UI. `[NOT IMPLEMENTED]`
- Không có upload logo/ảnh đại diện chủ sân. `[VERIFIED]`
- Lỗi trùng SĐT không có thông điệp nghiệp vụ rõ ràng (đề xuất kiểm tra trước/cập nhật unique conflict → 409). `[INFERRED]`
- Hồ sơ chủ sân và hồ sơ người chơi dùng chung bảng `users` nhưng schema/route riêng; cần đồng bộ nếu thêm trường dùng chung.

## 15. References

- Mã: [courts.routes.ts](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts), [courts.schema.ts](../../../../apps/backend/src/modules/venue/courts/courts.schema.ts), [courts.service.ts](../../../../apps/backend/src/modules/venue/courts/courts.service.ts), [courts.repository.ts](../../../../apps/backend/src/modules/venue/courts/courts.repository.ts).
- UI: [PartnerOwnerProfile.tsx](../../../../apps/frontend/src/pages/partner/PartnerOwnerProfile.tsx), [PartnerOverview.tsx](../../../../apps/frontend/src/pages/partner/PartnerOverview.tsx).
- Liên quan: [ACC-01](../accounts-access/acc-01-authentication-sessions.md), [VO-02](./vo-02-venue-management.md), [AD-03](../administration/ad-03-venue-moderation.md).
- Tài liệu: [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md), [05-api-xac-thuc-va-phan-quyen.md](../../../technical/05-api-xac-thuc-va-phan-quyen.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| API hồ sơ chủ sân chỉ sửa displayName/phone/bio, role VENUE_OWNER | `courts.schema.ts`, `courts.routes.ts` | Verified | 2026-12-30 |
| Onboarding pháp lý chưa có backend/API | Danh sách route 132 định nghĩa + các trang `VenueOwner*` | Verified (not implemented) | 2026-12-30 |
| Trùng SĐT khi cập nhật hồ sơ trả mã gì | Chưa chạy thử DB conflict | Unknown | 2026-12-30 |
| UI lưu hồ sơ thành công trên trình duyệt thật | Chưa chạy E2E | Not Verified | 2026-12-30 |
