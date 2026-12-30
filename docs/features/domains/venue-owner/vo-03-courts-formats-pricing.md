# VO-03 — Quản lý sân con, định dạng & bảng giá

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Vận hành chủ sân](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `VENUE_OWNER` |
| Lối vào UI | `/doi-tac/san-bang-gia`, `/doi-tac/lich-trong-bao-tri` |
| API chính | `GET /courts/owner`, `POST /courts`, `PATCH/DELETE /courts/:courtId`, `PATCH /courts/:courtId/pricing` |
| Dữ liệu | `courts`, `venues`, `sports`, `court_slots`, `court_bookings` |
| Phụ thuộc ngoài | Không |

## 1. What

- Thêm/sửa/xóa sân con trong cụm sân của chủ sân: tên, môn, loại mặt sân, định dạng thi đấu, trạng thái (`ACTIVE`, `MAINTENANCE`, `INACTIVE`). `[VERIFIED]`
- Xem danh sách sân của mình kèm khung giờ (lọc `from`/`to`), giá, trạng thái. `[VERIFIED]`
- Cập nhật giá hàng loạt cho các khung giờ chưa đặt theo khoảng ngày/giờ. `[VERIFIED]`
- Giới hạn môn/định dạng theo cấu hình môn (`match-formats.ts`) và số sân theo cụm sân. `[VERIFIED]`

## 2. Why

- Mỗi cụm sân có nhiều sân con và mỗi môn có định dạng/giá khác nhau; chủ sân cần tự quản lý cấu trúc này. `[INFERRED]`
- Bảng giá theo khung giờ và cập nhật hàng loạt giúp vận hành giá linh hoạt theo giờ cao điểm. `[INFERRED]`

## 3. Who

- Chỉ `VENUE_OWNER` cho `/courts/*` (auth + role + trusted origin). `[VERIFIED]`
- Người chơi/khách xem kết quả gián tiếp qua [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md) (chỉ sân `ACTIVE`). `[VERIFIED]`

## 4. When

- Khi thêm sân mới vào cụm sân, đổi trạng thái bảo trì/ngừng dùng, sửa định dạng/mặt sân hoặc điều chỉnh giá khung giờ. `[VERIFIED]`

## 5. UX/Usage

- `/doi-tac/san-bang-gia`: chọn cụm sân, xem danh sách sân con, thêm/sửa/xóa sân, đổi trạng thái, đổi giá hàng loạt; hiển thị lỗi validate và xung đột booking. `[VERIFIED]`
- `/doi-tac/lich-trong-bao-tri`: quản lý lịch/khung giờ theo sân (thuộc [VO-04](./vo-04-schedule-auto-slots.md), [VO-05](./vo-05-manual-slots-locks.md)). `[VERIFIED]`

## 6. Business Rules

1. `POST /courts`: `venueId` UUID (phải thuộc chủ sân), `sportId` 1..32767 (môn active), `name` 1–80 trim, `surfaceType` tối đa 50 (tùy chọn), `matchFormats` mảng 1–3 phần tử không trùng thuộc enum `1v1|2v2|5v5|7v7|11v11` (tùy chọn), `status` mặc định `ACTIVE`. `[VERIFIED]`
2. Mỗi cụm sân tối đa **3 môn thể thao khác nhau**; mỗi môn tối đa **100 sân** (kiểm tra khi tạo sân mới; theo summary đã xác minh). `[VERIFIED]`
3. Định dạng thi đấu phải hợp lệ cho từng môn theo `match-formats.ts` (ví dụ FOOTBALL/PICKLEBALL/BADMINTON có tập định dạng cho phép); định dạng không hợp lệ → 400. `[VERIFIED]`
4. `PATCH /courts/:courtId`: cho phép đổi `name`, `sportId`, `surfaceType` (nullable), `matchFormats`, `status`; ít nhất một trường; sân phải thuộc cụm sân của chủ sân. `[VERIFIED]`
5. `DELETE /courts/:courtId`: bị chặn nếu sân có lịch sử booking (bất kỳ trạng thái nào? theo repository: có booking thì không xóa); nếu không có booking thì xóa cascade khung giờ của sân. `[VERIFIED]`
6. `GET /courts/owner`: trả sân của chủ sân (kèm venue, môn, khung giờ, booking), hỗ trợ lọc `from`/`to` dạng `YYYY-MM-DD` hợp lệ, `from <= to`. `[VERIFIED]`
7. `PATCH /courts/:courtId/pricing`: `{ price > 0 ≤ 9.999.999.999, fromDate?, toDate?, startHour? 0..23, endHour? 1..24 }`; chỉ cập nhật khung giờ **chưa bị khóa, chưa bắt đầu và chưa có booking hiệu lực** (theo điều kiện lọc của repository); trả số lượng cập nhật/bỏ qua. `[VERIFIED]`
8. Giá khung giờ luôn là số nguyên VND dương (validate ở schema slot/pricing); giới hạn trên 9.999.999.999. `[VERIFIED]`
9. Xóa/sửa sân không được phép nếu không sở hữu; trạng thái `INACTIVE`/`MAINTENANCE` ẩn khỏi đặt sân công khai nhưng vẫn quản trị được. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Chủ sân chọn cụm sân"] --> B["GET /courts/owner?from=&to="]
  B --> C{"Thao tác"}
  C -- "Thêm sân" --> D["POST /courts"]
  C -- "Sửa sân" --> E["PATCH /courts/:courtId"]
  C -- "Đổi giá hàng loạt" --> F["PATCH /courts/:courtId/pricing"]
  C -- "Xóa sân" --> G{"Có booking?"}
  G -- Có --> H["Chặn 409"]
  G -- Không --> I["DELETE /courts/:courtId + xóa slot"]
  D --> J["Kiểm tra ≤3 môn, ≤100 sân/môn, định dạng hợp lệ"]
  F --> K["Chỉ cập nhật slot chưa khóa/chưa đặt/chưa bắt đầu"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/venue/courts/courts.routes.ts](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts) | Route `/owner`, `/`, `/:courtId`, `/:courtId/pricing` | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.schema.ts](../../../../apps/backend/src/modules/venue/courts/courts.schema.ts) | `createCourtSchema`, `updateCourtSchema`, `batchUpdatePricingSchema`, `ownerCourtsQuerySchema` | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/match-formats.ts](../../../../apps/backend/src/modules/venue/courts/match-formats.ts) | Tập định dạng hợp lệ theo môn | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.service.ts](../../../../apps/backend/src/modules/venue/courts/courts.service.ts) | `getOwnerCourts`, `createCourt`, `updateCourt`, `deleteCourt`, `updateCourtPricing` | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.repository.ts](../../../../apps/backend/src/modules/venue/courts/courts.repository.ts) | Đếm giới hạn sân/môn, kiểm tra booking, cập nhật giá hàng loạt | `[VERIFIED]` |
| [apps/frontend/src/pages/partner/PartnerVenuePricing.tsx](../../../../apps/frontend/src/pages/partner/PartnerVenuePricing.tsx) | UI sân & bảng giá | `[VERIFIED]` |
| [apps/frontend/src/lib/courts-api.ts](../../../../apps/frontend/src/lib/courts-api.ts) | Client sân/bảng giá | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `venues` | `id`, `owner_user_id`, `status`, `open_time`, `close_time` | Chủ sân, điều kiện hoạt động |
| `courts` | `id`, `venue_id`, `sport_id`, `name`, `surface_type`, `match_formats`, `status` | Sân con; ràng buộc theo môn/định dạng |
| `sports` | `id`, `code`, `is_active` | Môn hợp lệ |
| `court_slots` | `court_id`, `starts_at`, `ends_at`, `price`, `locked_at` | Giá/khung giờ bị cập nhật hàng loạt |
| `court_bookings` | `court_slot_id`, `status` | Chặn xóa sân/slot và loại khỏi cập nhật giá |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /courts/owner?from=&to=` | VENUE_OWNER | `{ courts[], venues[]? }` | Query strict ngày hợp lệ |
| `POST /courts` | VENUE_OWNER + trusted origin | `{ venueId, sportId, name, surfaceType?, matchFormats?, status? }` → `201 { court }` | 400/403/404/409 (giới hạn) |
| `PATCH /courts/:courtId` | VENUE_OWNER + trusted origin | Một phần các trường sân → `{ court }` | 400/404 |
| `DELETE /courts/:courtId` | VENUE_OWNER + trusted origin | `{}` → `{ message }` | 409 nếu có booking |
| `PATCH /courts/:courtId/pricing` | VENUE_OWNER + trusted origin | `{ price, fromDate?, toDate?, startHour?, endHour? }` → kết quả cập nhật | 400 validation; bỏ qua slot khóa/đã đặt |

Không có notification/event khi sửa sân/giá (không thấy tạo notification trong luồng này). `[VERIFIED]` theo service.

## 11. Exceptions / Edge Cases

- `venueId` không thuộc chủ sân → 404/403 (không tạo được). `[VERIFIED]`
- Thêm sân vượt quá 3 môn hoặc 100 sân/môn → lỗi nghiệp vụ 400/409 kèm thông điệp giới hạn. `[VERIFIED]`
- `matchFormats` trùng phần tử/không thuộc enum/không hợp lệ với môn → 400. `[VERIFIED]`
- Sửa sân đổi môn sang môn thứ 4 hoặc vượt 100 sân/môn → kiểm tra tương tự khi tạo (service/repository). `[VERIFIED]`
- Xóa sân đã có booking → 409; sân chưa có booking xóa kèm slot. `[VERIFIED]`
- `from > to` → 400; ngày không tồn tại (2026-02-30) → 400. `[VERIFIED]`
- `PATCH pricing`: slot đã khóa/đã bắt đầu/có booking không bị đổi giá; kết quả có thể gồm `updated` và `skipped`. `[VERIFIED]`
- `price` vượt 9.999.999.999 hoặc ≤0/lẻ → 400 theo schema. `[VERIFIED]`
- Không có sân nào: danh sách rỗng. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [VO-02](./vo-02-venue-management.md) (cụm sân, giờ mở cửa), [NP-02](../notifications-platform/np-02-platform-settings-maintenance.md) (danh mục môn active), schema courts/slots.
- Ảnh hưởng trực tiếp [VO-04](./vo-04-schedule-auto-slots.md)/[VO-05](./vo-05-manual-slots-locks.md) (sinh khung giờ theo sân), [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md)/[VD-02](../venue-discovery/vd-02-direct-booking.md) (sân ACTIVE + giá), [MT-01](../matches-teams/mt-01-match-creation.md) (chọn slot/định dạng), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md) (doanh thu sân).
- Thay đổi giá chỉ áp dụng slot chưa đặt; không hồi tố booking/đối soát đã tạo.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/courts.test.mjs](../../../../apps/backend/test/courts.test.mjs) | CRUD sân, giới hạn, định dạng, giá | Có trong bộ 24 test |
| [apps/backend/test/slot-lock.test.mjs](../../../../apps/backend/test/slot-lock.test.mjs) | Khóa/cập nhật slot | Có trong bộ 24 test |
| [apps/backend/test/court-schedule-unit.test.mjs](../../../../apps/backend/test/court-schedule-unit.test.mjs) | Logic lịch/khung giờ | Có trong bộ 24 test |
| Đọc mã schema/service/repository | Xác minh giới hạn & điều kiện cập nhật giá | Đã làm |
| E2E UI chủ sân | Chưa chạy trình duyệt | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Không có phân trang danh sách sân; giới hạn cứng theo cụm (100 sân/môn, 3 môn) nhưng chủ sân có thể có nhiều cụm sân. `[VERIFIED]`
- Không có lịch sử thay đổi giá; cập nhật hàng loạt không hỗ trợ chọn từng slot cụ thể. `[VERIFIED]`
- Không thể xóa sân đã từng có booking (không archive); chỉ chuyển `INACTIVE`. `[VERIFIED]`
- Định dạng môn cố định trong mã (`match-formats.ts`), không cấu hình động qua admin. `[VERIFIED]`
- Không upload ảnh riêng cho từng sân con (chỉ ảnh bìa cụm sân ở VO-02). `[VERIFIED]`

## 15. References

- Mã: [courts.routes.ts](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts), [courts.schema.ts](../../../../apps/backend/src/modules/venue/courts/courts.schema.ts), [match-formats.ts](../../../../apps/backend/src/modules/venue/courts/match-formats.ts), [courts.service.ts](../../../../apps/backend/src/modules/venue/courts/courts.service.ts), [courts-api.ts](../../../../apps/frontend/src/lib/courts-api.ts).
- UI: [PartnerVenuePricing.tsx](../../../../apps/frontend/src/pages/partner/PartnerVenuePricing.tsx).
- Liên quan: [VO-02](./vo-02-venue-management.md), [VO-04](./vo-04-schedule-auto-slots.md), [VO-05](./vo-05-manual-slots-locks.md), [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md), [MT-01](../matches-teams/mt-01-match-creation.md).
- Tài liệu: [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md), [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Giới hạn ≤3 môn/cụm sân, ≤100 sân/môn, định dạng theo môn | `courts.schema.ts`, `match-formats.ts`, `courts.repository.ts` | Verified | 2026-12-30 |
| Xóa sân có booking bị chặn | `courts.repository.ts` | Verified | 2026-12-30 |
| Cập nhật giá hàng loạt chỉ áp dụng slot đủ điều kiện | `courts.repository.ts` | Verified | 2026-12-30 |
| Giao diện chủ sân hoạt động đúng trên trình duyệt | Chưa chạy E2E | Not Verified | 2026-12-30 |
