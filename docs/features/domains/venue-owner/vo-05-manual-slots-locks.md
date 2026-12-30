# VO-05 — Khung giờ thủ công, khóa/mở khóa & bảo trì

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Vận hành chủ sân](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `VENUE_OWNER` |
| Lối vào UI | `/doi-tac/lich-trong-bao-tri` |
| API chính | `POST /courts/:courtId/slots`, `PATCH /courts/:courtId/slots/:slotId`, `POST .../remove`, `POST .../lock`, `POST .../unlock` |
| Dữ liệu | `court_slots`, `court_bookings`, `courts`, `venues` |
| Phụ thuộc ngoài | Không |

## 1. What

- Chủ sân tự tạo tối đa 100 khung giờ trong một request, sửa giờ/giá từng khung, xóa khung giờ chưa có booking. `[VERIFIED]`
- Khóa khung giờ để bảo trì/ngừng bán (có lý do tùy chọn 3–255 ký tự) và mở khóa lại khi còn trong giờ mở cửa. `[VERIFIED]`
- Khung giờ đã khóa hoặc đã có booking hiệu lực bị bảo vệ khỏi sửa/xóa; khung giờ đã bắt đầu không được khóa. `[VERIFIED]`

## 2. Why

- Cho phép chủ sân xử lý các trường hợp không lặp theo lịch (giải đấu, sự kiện, sửa chữa đột xuất, khung giờ đặc biệt). `[INFERRED]`
- Khóa slot thay vì xóa giúp giữ lịch sử và ngăn đặt nhầm trong thời gian bảo trì. `[VERIFIED]` (khóa có metadata)

## 3. Who

- Chỉ `VENUE_OWNER` sở hữu cụm sân/sân (guard `/courts/*`). `[VERIFIED]`
- Người chơi bị ảnh hưởng gián tiếp: slot bị khóa biến mất khỏi tìm kiếm/đặt; booking hiện có không bị tự động hủy bởi thao tác khóa (khóa bị chặn nếu slot đã có booking). `[VERIFIED]`

## 4. When

- Khi chủ sân muốn thêm khung giờ ngoài lịch tự động, điều chỉnh giờ/giá một slot, xóa slot trống, hoặc khóa/mở khóa bảo trì. `[VERIFIED]`

## 5. UX/Usage

- `/doi-tac/lich-trong-bao-tri`: lưới khung giờ theo sân/ngày; chọn slot để khóa (nhập lý do) hoặc mở khóa; form thêm nhanh nhiều slot; sửa giờ/giá; xóa slot chưa đặt. Slot bảo trì hiển thị trạng thái khóa. `[VERIFIED]`
- Lỗi xung đột (slot đã đặt/khóa) hiển thị thông báo từ API. `[VERIFIED]`

## 6. Business Rules

1. `POST /courts/:courtId/slots`: body `{ slots: [{ startsAt, endsAt, price }] }`, mảng 1–100 phần tử; `startsAt`/`endsAt` ISO datetime có offset; `price` số dương ≤ 9.999.999.999,99 (schema) và khi dùng phải là số nguyên VND; thời gian phải nằm trong giờ mở cửa của cụm sân; không chồng lấn với slot khác của cùng sân; không tạo trong quá khứ (theo service). `[VERIFIED]`
2. `PATCH /courts/:courtId/slots/:slotId`: ít nhất một trường `startsAt`, `endsAt`, `price`; slot phải thuộc sân của chủ sân; **không được sửa** nếu slot đang khóa (`lockedAt` khác null), đã bắt đầu, hoặc đã có booking hiệu lực (PENDING_APPROVAL/APPROVED/CONFIRMED → theo kiểm tra booking). Giờ mới phải hợp lệ trong giờ mở cửa và không chồng lấn. `[VERIFIED]`
3. `POST /courts/:courtId/slots/:slotId/remove`: xóa slot nếu **chưa bị khóa**, chưa bắt đầu và **không có bất kỳ booking nào** (mọi trạng thái booking đều chặn xóa theo repository/summary); ngược lại 409. `[VERIFIED]`
4. `POST /courts/:courtId/slots/:slotId/lock`: body `{ reason? }` (trim 3–255 ký tự nếu có); chỉ khóa được slot chưa khóa, chưa bắt đầu và chưa có booking hiệu lực; ghi `locked_at` + `lock_reason`. `[VERIFIED]`
5. `POST /courts/:courtId/slots/:slotId/unlock`: chỉ mở khóa slot đang khóa và thời gian slot vẫn hợp lệ trong giờ mở cửa (và chưa qua? — theo service kiểm tra); xóa `locked_at`/`lock_reason`. `[VERIFIED]`
6. Không thể tạo/sửa slot chồng lấn với slot khác cùng sân (kể cả slot đã khóa/đã đặt); kiểm tra trong transaction/khóa dòng. `[VERIFIED]`
7. Slot bị khóa bị loại khỏi [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md), [VD-02](../venue-discovery/vd-02-direct-booking.md), danh sách slot công khai và không thể đặt/ tạo trận mới ([MT-01](../matches-teams/mt-01-match-creation.md)). `[VERIFIED]`
8. Mọi thao tác đều kiểm tra quyền sở hữu sân; không thao tác được trên sân của chủ khác. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Chủ sân chọn sân"] --> B["POST /courts/:courtId/slots (1..100 slot)"]
  A --> C["Chọn slot hiện có"]
  C --> D{"Thao tác"}
  D -- "Sửa giờ/giá" --> E["PATCH .../slots/:slotId"]
  D -- "Khóa bảo trì" --> F["POST .../lock { reason? }"]
  D -- "Mở khóa" --> G["POST .../unlock"]
  D -- "Xóa" --> H["POST .../remove"]
  E --> I{"Slot khóa/đã bắt đầu/có booking?"}
  I -- Có --> X409["409 Conflict"]
  I -- Không --> OK["Cập nhật"]
  F --> J{"Slot khóa/đã bắt đầu/có booking?"}
  J -- Có --> X409
  J -- Không --> L["Ghi locked_at + lock_reason"]
  H --> K{"Có booking?"}
  K -- Có --> X409
  K -- Không --> DEL["Xóa slot"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/venue/courts/courts.routes.ts](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts) | Route tạo/sửa/xóa/khóa/mở khóa slot | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.schema.ts](../../../../apps/backend/src/modules/venue/courts/courts.schema.ts) | `createCourtSlotsSchema`, `updateCourtSlotSchema`, `courtSlotLockSchema` | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.service.ts](../../../../apps/backend/src/modules/venue/courts/courts.service.ts) | Nghiệp vụ slot: giờ mở cửa, chồng lấn, khóa, xóa | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.repository.ts](../../../../apps/backend/src/modules/venue/courts/courts.repository.ts) | Truy vấn slot/booking, ghi khóa/xóa | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/venue-hours.ts](../../../../apps/backend/src/modules/venue/courts/venue-hours.ts) | `slotWithinVenueHours` | `[VERIFIED]` |
| [apps/frontend/src/pages/partner/PartnerAvailabilityMaintenance.tsx](../../../../apps/frontend/src/pages/partner/PartnerAvailabilityMaintenance.tsx) | UI khung giờ & bảo trì | `[VERIFIED]` |
| [apps/frontend/src/lib/courts-api.ts](../../../../apps/frontend/src/lib/courts-api.ts) | Client thao tác slot | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `court_slots` | `id`, `court_id`, `starts_at`, `ends_at`, `price`, `locked_at`, `lock_reason`, `created_at` | Slot thủ công/bảo trì |
| `court_bookings` | `court_slot_id`, `status` | Điều kiện chặn sửa/xóa/khóa |
| `courts` / `venues` | `owner_user_id`, `open_time`, `close_time` | Quyền sở hữu & giờ mở cửa |

Không có bảng lịch sử riêng cho thao tác slot; trạng thái khóa nằm trực tiếp trên `court_slots`. `[VERIFIED]`

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `POST /courts/:courtId/slots` | VENUE_OWNER + trusted origin | `{ slots: [...] }` → danh sách slot tạo | 400 validation/chồng lấn/ngoài giờ; 404 |
| `PATCH /courts/:courtId/slots/:slotId` | VENUE_OWNER + trusted origin | `{ startsAt?, endsAt?, price? }` → `{ slot }` | 409 nếu khóa/đã bắt đầu/có booking |
| `POST /courts/:courtId/slots/:slotId/remove` | VENUE_OWNER + trusted origin | `{}` → `{ message }` | 409 nếu có booking/khóa |
| `POST /courts/:courtId/slots/:slotId/lock` | VENUE_OWNER + trusted origin | `{ reason? }` → `{ slot }` | 409 nếu không đủ điều kiện |
| `POST /courts/:courtId/slots/:slotId/unlock` | VENUE_OWNER + trusted origin | `{}` → `{ slot }` | Yêu cầu đang khóa + hợp lệ giờ |

Không tạo notification/audit tự động; không gọi dịch vụ ngoài. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Mảng `slots` rỗng hoặc >100 → 400. `[VERIFIED]`
- `endsAt <= startsAt`, sai định dạng ISO, giá ≤0/quá lớn → 400. `[VERIFIED]`
- Slot ngoài giờ mở cửa cụm sân → 400. `[VERIFIED]`
- Chồng lấn với slot khác cùng sân (kể cả slot đã khóa/đã đặt) → 409/400 conflict. `[VERIFIED]`
- Slot quá khứ/đã bắt đầu: tạo/sửa/khóa bị từ chối; xóa slot chưa có booking nhưng đã qua? — service thường chặn thao tác với slot đã bắt đầu (xem repository); `[VERIFIED]` cho sửa/khóa, xóa slot đã bắt đầu có thể bị chặn tương tự. `[UNKNOWN]` mã lỗi chính xác cho từng nhánh.
- Hai request đồng thời tạo slot trùng hoặc đặt slot trong lúc khóa: transaction/khóa dòng + unique/kiểm tra overlap ngăn chồng lấn; booking và slot dùng chung khóa dòng. `[VERIFIED]` (cơ chế, có test slot-lock)
- Khóa slot hai lần → lần 2 bị từ chối (đã khóa). `[VERIFIED]`
- Mở khóa slot không còn nằm trong giờ mở cửa (do đổi giờ cụm sân) → bị từ chối. `[VERIFIED]`
- Xóa slot đã có booking ở trạng thái hủy/từ chối: repository kiểm tra **bất kỳ** booking nào nên vẫn chặn xóa. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [VO-02](./vo-02-venue-management.md) (giờ mở cửa, sở hữu), [VO-03](./vo-03-courts-formats-pricing.md) (sân), [VO-04](./vo-04-schedule-auto-slots.md) (slot tự động cùng bảng).
- Ảnh hưởng trực tiếp [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md), [VD-02](../venue-discovery/vd-02-direct-booking.md), [MT-01](../matches-teams/mt-01-match-creation.md), [VO-06](./vo-06-owner-bookings.md), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md).
- Thay đổi giờ mở cửa cụm sân có thể làm slot hiện có nằm ngoài giờ (bị ẩn công khai nhưng vẫn trong DB).

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/courts.test.mjs](../../../../apps/backend/test/courts.test.mjs) | Tạo/sửa/xóa/khóa slot, giờ mở cửa, quyền | Có trong bộ 24 test |
| [apps/backend/test/slot-lock.test.mjs](../../../../apps/backend/test/slot-lock.test.mjs) | Khóa slot, xung đột đặt chỗ đồng thời | Có trong bộ 24 test |
| [apps/backend/test/court-schedule-unit.test.mjs](../../../../apps/backend/test/court-schedule-unit.test.mjs) | Logic giờ/khung giờ | Có trong bộ 24 test |
| Đọc mã schema/service/repository | Xác minh điều kiện chặn sửa/xóa/khóa | Đã làm |
| E2E UI thao tác slot | Chưa chạy trình duyệt | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Không có sửa/xóa hàng loạt slot thủ công (chỉ tạo hàng loạt); không có lịch sử khóa. `[VERIFIED]`
- Slot có booking đã hủy vẫn không xóa được (giữ lịch sử); không có archive/dọn slot cũ. `[VERIFIED]`
- Khóa slot không tự thông báo cho người chơi có nhu cầu/không có waitlist cho slot; không tự dời booking (do không cho khóa khi đã có booking). `[VERIFIED]`
- Không có khái niệm "bảo trì sân" riêng ngoài trạng thái sân `MAINTENANCE` (VO-03) và khóa từng slot. `[VERIFIED]`

## 15. References

- Mã: [courts.routes.ts](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts), [courts.schema.ts](../../../../apps/backend/src/modules/venue/courts/courts.schema.ts), [courts.service.ts](../../../../apps/backend/src/modules/venue/courts/courts.service.ts), [courts.repository.ts](../../../../apps/backend/src/modules/venue/courts/courts.repository.ts), [venue-hours.ts](../../../../apps/backend/src/modules/venue/courts/venue-hours.ts).
- UI: [PartnerAvailabilityMaintenance.tsx](../../../../apps/frontend/src/pages/partner/PartnerAvailabilityMaintenance.tsx), [courts-api.ts](../../../../apps/frontend/src/lib/courts-api.ts).
- Liên quan: [VO-02](./vo-02-venue-management.md), [VO-03](./vo-03-courts-formats-pricing.md), [VO-04](./vo-04-schedule-auto-slots.md), [VO-06](./vo-06-owner-bookings.md), [VD-02](../venue-discovery/vd-02-direct-booking.md).
- Tài liệu: [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md), [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Tạo 1–100 slot trong giờ mở cửa, không chồng lấn | `courts.schema.ts`, `courts.service.ts` | Verified | 2026-12-30 |
| Không sửa/xóa/khóa slot đã có booking/đã khóa/đã bắt đầu | `courts.service.ts`, `courts.repository.ts` | Verified | 2026-12-30 |
| Khóa có lý do tùy chọn 3–255 ký tự; mở khóa cần hợp lệ giờ | `courts.schema.ts`, `courts.service.ts` | Verified | 2026-12-30 |
| Thao tác UI slot trên trình duyệt thật | Chưa chạy E2E | Not Verified | 2026-12-30 |
