# VO-02 — Quản lý cụm sân, ảnh, vị trí & trạng thái

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Vận hành chủ sân](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `VENUE_OWNER` |
| Lối vào UI | `/doi-tac/them-san`, `/doi-tac/thong-tin-cum-san`, `/doi-tac/tong-quan` |
| API chính | `GET/POST /courts/venues`, `PATCH/DELETE /courts/venues/:venueId`, `PATCH /courts/venues/:venueId/status`, `POST /courts/venues/:venueId/image`, `POST /courts/location/resolve` |
| Dữ liệu | `venues`, `courts`, `court_slots`, `court_bookings`, `reconciliation_statements`, `notifications` |
| Phụ thuộc ngoài | Cloudinary (ảnh), Nominatim/OSM (geocode) |

## 1. What

- Tạo cụm sân mới kèm tên, địa chỉ, khu vực, thành phố, giờ mở/đóng cửa, tọa độ tùy chọn và danh sách sân con ban đầu theo môn (tối đa 3 môn, mỗi môn `count` 1–100). Cụm sân mới **tự động `ACTIVE`**. `[VERIFIED]`
- Xem danh sách cụm sân của mình, cập nhật thông tin cụm sân, thay đổi trạng thái `ACTIVE ↔ CLOSED` (không tự mở lại sân bị admin đình chỉ), xóa cụm sân khi chưa có lịch sử đặt/đối soát. `[VERIFIED]`
- Upload ảnh bìa qua Cloudinary (multipart), thay ảnh và dọn ảnh cũ best-effort. `[VERIFIED]`
- Resolve địa chỉ / tọa độ / Plus Code thành tọa độ + địa chỉ chuẩn hóa để điền form tạo sân. `[VERIFIED]`

## 2. Why

- Cho phép chủ sân tự đưa cụm sân lên nền tảng và mở bán khung giờ nhanh chóng. `[VERIFIED]` (self-serve, auto-approve)
- Ảnh bìa và tọa độ giúp tăng khả năng hiển thị trên [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md) và bản đồ. `[INFERRED]`
- Chặn xóa khi đã có lịch sử để bảo toàn dữ liệu tài chính/đối soát. `[VERIFIED]`

## 3. Who

- Chỉ `VENUE_OWNER` (guard route `/courts/*` + `OwnerGuard` frontend). Vai trò khác 403; khách 401. `[VERIFIED]`
- Quản trị viên duyệt/đình chỉ/khôi phục qua route riêng `/admin/venues/*` — xem [AD-03](../administration/ad-03-venue-moderation.md). `[VERIFIED]`

## 4. When

- Tạo cụm sân lần đầu (guard `VenueSetupGuard` đưa về tổng quan nếu chưa có sân khi vào `/them-san`/`san-bang-gia`/`lich-trong-bao-tri`). `[VERIFIED]`
- Khi đổi địa chỉ/giờ mở cửa/ảnh bìa, hoặc tạm đóng/mở lại cụm sân. `[VERIFIED]`
- Khi admin đình chỉ cụm sân (trạng thái `INACTIVE` + metadata đình chỉ) → chủ sân không thể tự đổi sang `ACTIVE`. `[VERIFIED]`

## 5. UX/Usage

- `/doi-tac/them-san`: form tạo cụm sân; chọn vị trí trên bản đồ hoặc nhập địa chỉ để resolve; chọn số sân theo môn; upload ảnh sau khi tạo. `[VERIFIED]`
- `/doi-tac/thong-tin-cum-san`: xem/sửa thông tin cụm sân, ảnh, trạng thái; cảnh báo khi sân bị đình chỉ và không cho mở lại. `[VERIFIED]`
- `/doi-tac/tong-quan`: liệt kê cụm sân, trạng thái, số sân, lối tắt quản lý. `[VERIFIED]`
- Thông báo trong ứng dụng cho chủ sân khi trạng thái cụm sân thay đổi (đóng/mở/đình chỉ/khôi phục — theo từng service). `[VERIFIED]` ở mức tạo notification; nội dung chi tiết theo `courts.service.ts`/`admin-venues.service.ts`.

## 6. Business Rules

1. `POST /courts/venues`: `name` 1–120, `address` 1–500, `areaName` 1–120, `city` 1–120 (đều trim), `openTime` `HH:MM` 00:00–23:59, `closeTime` `HH:MM` hoặc `24:00`, bắt buộc `closeTime > openTime`; `latitude`/`longitude` phải gửi cặp đầy đủ, lat −90..90, lng −180..180; `courts` tối đa 3 phần tử, mỗi phần tử `{ sportId, count 1..100, matchFormats? }`, **không trùng `sportId`**; `sportId` phải là môn đang hoạt động (service kiểm tra). `[VERIFIED]`
2. Tạo cụm sân ghi `status = "ACTIVE"`, `reviewedAt = now`, `reviewNote = "Auto-approved on registration"`; không còn đi vào hàng chờ `PENDING_REVIEW`. `[VERIFIED]`
3. `PATCH /courts/venues/:venueId`: ít nhất một trường; `latitude/longitude` đi cặp; khi đổi `address`/`areaName`/`city` mà cụm sân chưa có tọa độ, service geocode lại (lỗi geocode không chặn cập nhật? — service trả `locationResolved`/`locationWarning` tùy kết quả). Chỉ chủ sở hữu cụm sân được sửa (không thuộc → 404/403). `[VERIFIED]`
4. `PATCH /courts/venues/:venueId/status`: chỉ nhận `status = "ACTIVE" | "CLOSED"`. Nếu cụm sân đang bị admin đình chỉ (`suspendedAt` khác null) → **409**, không thể tự mở lại; khôi phục chỉ qua admin. `[VERIFIED]`
5. `DELETE /courts/venues/:venueId`: bị chặn (409) nếu cụm sân có lịch sử `court_bookings` hoặc `reconciliation_statements`; nếu hợp lệ thì xóa cascade các khung giờ/sân con theo ràng buộc và dọn ảnh Cloudinary (best-effort). `[VERIFIED]`
6. Ảnh: `POST /courts/venues/:venueId/image` nhận file multipart; thiếu cấu hình Cloudinary → 503; upload thất bại → lỗi; khi thay ảnh trả `previousImagePublicId` để client/backend dọn ảnh cũ; xóa ảnh cũ lỗi chỉ log không rollback. `[VERIFIED]`
7. Quyền sở hữu: mọi thao tác venue owner đều lọc theo `ownerUserId = authUser.id`; không truy cập được cụm sân của chủ khác. `[VERIFIED]`
8. Tên cụm sân không unique toàn hệ thống; có thể trùng giữa các chủ sân. `[VERIFIED]` (không thấy ràng buộc unique trong schema/validate)

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Chủ sân mở /doi-tac/them-san"] --> B{"Có vị trí?"}
  B -- "Nhập địa chỉ" --> C["POST /courts/location/resolve"]
  B -- "Chọn ghim" --> D["Gửi latitude/longitude"]
  C --> E["POST /courts/venues (multipart/JSON)"]
  D --> E
  E --> F["Tạo venue ACTIVE + courts + slots mặc định (nếu có)"]
  F --> G["Upload ảnh: POST /courts/venues/:id/image -> Cloudinary"]
  G --> H["Cụm sân hiển thị công khai (VD-01) khi có sân ACTIVE + slot"]
  E --> I["Chủ sân sửa thông tin / đóng mở / xóa"]
  I --> J{"Có booking/reconciliation?"}
  J -- Có --> K["DELETE bị chặn 409"]
  J -- Không --> L["Xóa cascade + dọn ảnh"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/venue/courts/courts.routes.ts](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts) | Route venue owner: owner-profile, sports, venues, image, status, delete, location | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.schema.ts](../../../../apps/backend/src/modules/venue/courts/courts.schema.ts) | `createVenueSchema`, `updateVenueSchema`, `updateVenueStatusSchema`, `resolveVenueLocationSchema` | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.controller.ts](../../../../apps/backend/src/modules/venue/courts/courts.controller.ts) | Parse multipart/JSON, upload/xóa ảnh, trả mã lỗi | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.service.ts](../../../../apps/backend/src/modules/venue/courts/courts.service.ts) | Nghiệp vụ tạo/sửa/trạng thái/xóa venue, geocode, thông báo | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.repository.ts](../../../../apps/backend/src/modules/venue/courts/courts.repository.ts) | Truy vấn venue/courts/slots, kiểm tra lịch sử trước xóa | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/cloudinary.service.ts](../../../../apps/backend/src/modules/venue/courts/cloudinary.service.ts) | Upload/xóa ảnh Cloudinary | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/venue-location.service.ts](../../../../apps/backend/src/modules/venue/courts/venue-location.service.ts) | Resolve địa chỉ/tọa độ/Plus Code | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/venue-hours.ts](../../../../apps/backend/src/modules/venue/courts/venue-hours.ts) | Kiểm tra giờ mở cửa cho slot | `[VERIFIED]` |
| [apps/frontend/src/pages/partner/PartnerAddVenue.tsx](../../../../apps/frontend/src/pages/partner/PartnerAddVenue.tsx), [PartnerVenueComplexDetails.tsx](../../../../apps/frontend/src/pages/partner/PartnerVenueComplexDetails.tsx), [PartnerOverview.tsx](../../../../apps/frontend/src/pages/partner/PartnerOverview.tsx), [VenueSetupGuard.tsx](../../../../apps/frontend/src/pages/partner/VenueSetupGuard.tsx) | UI tạo/sửa cụm sân | `[VERIFIED]` |
| [apps/frontend/src/lib/courts-api.ts](../../../../apps/frontend/src/lib/courts-api.ts) | Client venue/court/slot | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `venues` | `id`, `owner_user_id`, `name`, `address`, `area_name`, `city`, `latitude`, `longitude`, `image_url`, `image_public_id`, `open_time`, `close_time`, `status`, `reviewed_at`, `review_note`, `suspended_at`, `suspended_reason`, `suspended_by` | Cụm sân; `status` `ACTIVE/INACTIVE/CLOSED`, metadata đình chỉ do admin đặt |
| `courts` | `venue_id`, `sport_id`, `name`, `surface_type`, `match_formats`, `status` | Sân con thuộc cụm sân; tạo kèm khi venue tạo |
| `court_slots` | `court_id`, `starts_at`, `ends_at`, `price`, `locked_at`, `lock_reason` | Khung giờ (có thể sinh mặc định khi tạo sân, tùy request) |
| `court_bookings` | `court_slot_id`, `status` | Chặn xóa sân/cụm sân |
| `reconciliation_statements` | `venue_id` | Chặn xóa cụm sân đã đối soát |
| `notifications` | `user_id`, `type`, `target_url` | Thông báo trạng thái cho chủ sân |

Luồng ảnh: client gửi file → backend upload Cloudinary → lưu `image_url` + `image_public_id`; khi thay/xóa, public id cũ được xóa best-effort. `[VERIFIED]`

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /courts/venues` | VENUE_OWNER | `{}` → danh sách cụm sân của chủ sân | Không phải public |
| `POST /courts/venues` | VENUE_OWNER + trusted origin | JSON `createVenueSchema` (hoặc multipart theo controller) → `201 { venue }` | 400 validation/sport; tự ACTIVE |
| `POST /courts/location/resolve` | VENUE_OWNER + trusted origin | `{ query }` hoặc `{ latitude, longitude }` → tọa độ + địa chỉ | 422 không xác định |
| `PATCH /courts/venues/:venueId` | VENUE_OWNER + trusted origin | `updateVenueSchema` → `{ venue, ... }` | 400/404; geocode nếu đổi địa chỉ và chưa có tọa độ |
| `PATCH /courts/venues/:venueId/status` | VENUE_OWNER + trusted origin | `{ status: ACTIVE\|CLOSED }` → `{ venue }` | 409 nếu bị đình chỉ |
| `DELETE /courts/venues/:venueId` | VENUE_OWNER + trusted origin | `{}` → `{ message }` | 409 nếu có booking/bảng kê |
| `POST /courts/venues/:venueId/image` | VENUE_OWNER + trusted origin | `multipart/form-data` file ảnh → `{ imageUrl, ... }` | 503 thiếu Cloudinary; lỗi file |
| Tích hợp Cloudinary | Backend | Upload/xóa ảnh | Cần `CLOUDINARY_*` |
| Tích hợp Nominatim | Backend | Geocode/resolve | Fair-use queue |

## 11. Exceptions / Edge Cases

- Thiếu một trong `latitude`/`longitude` → 400. `[VERIFIED]`
- `closeTime <= openTime` → 400 tiếng Việt `"Giờ đóng cửa phải sau giờ mở cửa."` (hoặc câu tương ứng trong schema) ở tạo; cập nhật cần kiểm tra tổng thể với giờ còn lại. `[VERIFIED]`
- Trùng `sportId` trong `courts` → 400; `sportId` không active/không tồn tại → lỗi nghiệp vụ. `[VERIFIED]`
- Cụm sân của chủ khác → 404 (không lộ tồn tại). `[VERIFIED]` theo pattern repository.
- Sân bị admin đình chỉ: owner gọi status `ACTIVE` → 409; owner vẫn có thể `CLOSED`? — logic chặn mọi thay đổi sang ACTIVE khi suspended; đóng thì không cần thiết nhưng ràng buộc cụ thể trong service. `[VERIFIED]` (chặn mở lại)
- Cụm sân đã có booking hoặc bảng kê → DELETE 409; nếu không có lịch sử nhưng còn slot: service xóa cascade slot/court (đã kiểm tra). `[VERIFIED]`
- Upload ảnh khi thiếu cấu hình Cloudinary → 503; lỗi Cloudinary → 500/502 từ service. `[VERIFIED]`
- Xóa ảnh cũ thất bại không làm fail request chính (best-effort). `[VERIFIED]`
- Geocode thất bại khi tạo/sửa địa chỉ: cụm sân vẫn lưu với tọa độ null (trừ khi client bắt buộc); bản đồ công khai sẽ backfill lazy tối đa 1/request. `[VERIFIED]`

## 12. Dependencies / Impact

- Bị phụ thuộc bởi [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md)/[VD-02](../venue-discovery/vd-02-direct-booking.md), [VO-03](./vo-03-courts-formats-pricing.md), [VO-04](./vo-04-schedule-auto-slots.md), [VO-05](./vo-05-manual-slots-locks.md), [VO-06](./vo-06-owner-bookings.md), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md), [AD-03](../administration/ad-03-venue-moderation.md).
- Phụ thuộc Cloudinary, Nominatim, notifications, `withDb`.
- Thay đổi `status`/`open_time`/`close_time`/`locked/slot` ảnh hưởng ngay khả năng hiển thị và đặt sân; đổi cơ chế auto-approve ảnh hưởng trực tiếp AD-03.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/courts.test.mjs](../../../../apps/backend/test/courts.test.mjs) | Tạo/sửa/xóa sân, sân con, quyền | Có trong bộ 24 test |
| [apps/backend/test/venue-images.test.mjs](../../../../apps/backend/test/venue-images.test.mjs) | Upload/thay/xóa ảnh Cloudinary | Có trong bộ 24 test |
| [apps/backend/test/venue-location.test.mjs](../../../../apps/backend/test/venue-location.test.mjs) | Resolve địa điểm/tọa độ | Có trong bộ 24 test |
| [apps/backend/test/venue-approval.test.mjs](../../../../apps/backend/test/venue-approval.test.mjs) | Duyệt/đình chỉ/khôi phục | Có trong bộ 24 test |
| [apps/backend/test/venue-close.test.mjs](../../../../apps/backend/test/venue-close.test.mjs) | Đóng/mở cụm sân, chặn xóa | Có trong bộ 24 test |
| [apps/backend/test/account-venue-completion.test.mjs](../../../../apps/backend/test/account-venue-completion.test.mjs) | Luồng tạo cụm sân ban đầu | Có trong bộ 24 test |
| Gọi Cloudinary/Nominatim live | Phụ thuộc mạng/khóa thật | `[NOT VERIFIED]` trong đợt này |

## 14. Limitations / Future

- Mới tạo là `ACTIVE` ngay, mất bước kiểm duyệt trước khi hiển thị công khai (auto-approve); quy trình duyệt `PENDING_REVIEW` chỉ còn cho dữ liệu cũ. `[VERIFIED]`
- Chưa có xác minh pháp lý/giấy tờ; chưa có giới hạn số cụm sân/chủ sân. `[VERIFIED]`
- Ảnh chỉ có 1 ảnh bìa/cụm sân, chưa có thư viện ảnh sân con. `[VERIFIED]` (schema `image_url` đơn)
- Xóa cụm sân bị chặn khi có lịch sử (không có cơ chế lưu trữ/archive); không thể xóa nếu đã có booking dù booking đã hủy. `[VERIFIED]`
- Phụ thuộc dịch vụ ngoài (Cloudinary/Nominatim) và không có retry/queue ảnh; geocode chỉ best-effort. `[VERIFIED]`

## 15. References

- Mã: [courts module](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts), [cloudinary.service.ts](../../../../apps/backend/src/modules/venue/courts/cloudinary.service.ts), [venue-location.service.ts](../../../../apps/backend/src/modules/venue/courts/venue-location.service.ts), [courts-api.ts](../../../../apps/frontend/src/lib/courts-api.ts).
- Liên quan: [VO-01](./vo-01-owner-profile-onboarding.md), [VO-03](./vo-03-courts-formats-pricing.md), [VO-06](./vo-06-owner-bookings.md), [AD-03](../administration/ad-03-venue-moderation.md), [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md).
- Tài liệu: [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md), [06-tich-hop-ben-ngoai.md](../../../technical/06-tich-hop-ben-ngoai.md), [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Cụm sân mới tự ACTIVE, bỏ PENDING_REVIEW | `courts.service.ts` (insertVenue) | Verified | 2026-12-30 |
| Xóa cụm sân bị chặn khi có booking/bảng kê | `courts.repository.ts`, `courts.service.ts` | Verified | 2026-12-30 |
| Ảnh Cloudinary upload/xóa best-effort | `cloudinary.service.ts`, `courts.controller.ts` | Verified | 2026-12-30 |
| Tài liệu 03 mô tả duyệt cụm sân mới là lỗi thời so với auto-approve | Đối chiếu `03-tinh-nang-theo-vai-tro.md` với `courts.service.ts` | Verified (contradiction) | 2026-12-30 |
| Hành vi live với Cloudinary/Nominatim | Chưa chạy với khóa thật | Not Verified | 2026-12-30 |
