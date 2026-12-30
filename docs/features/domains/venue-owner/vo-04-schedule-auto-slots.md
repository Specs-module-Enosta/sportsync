# VO-04 — Lịch tuần & sinh khung giờ tự động

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Vận hành chủ sân](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `VENUE_OWNER`; cron Worker hệ thống |
| Lối vào UI | `/doi-tac/lich-trong-bao-tri` |
| API chính | `GET/PUT /courts/:courtId/schedule`, `POST /courts/:courtId/slots/auto-week`, `POST /courts/slots/ensure-week` |
| Dữ liệu | `court_schedules`, `court_slots`, `courts`, `venues`, `sports` |
| Phụ thuộc ngoài | Không (cron Cloudflare Worker) |

## 1. What

- Chủ sân cấu hình lịch mở khung giờ theo tuần cho từng sân: bật/tắt, các ngày trong tuần (0=Chủ nhật → 6=Thứ bảy), giờ mở/đóng, thời lượng mỗi khung (15–240 phút), giá mỗi khung, danh sách ngày đóng cửa (`closedDates`, tối đa 366). `[VERIFIED]`
- Sinh khung giờ cho một tuần cụ thể (`auto-week`, 1–7 ngày, mặc định 7 ngày từ hôm nay theo giờ VN) dựa trên lịch tuần đang bật. `[VERIFIED]`
- Tạo nhanh lịch mặc định (hằng ngày 00:00–24:00, khung 30 phút, giá 100.000đ) cho tất cả sân của chủ sân nếu chưa có lịch, rồi sinh khung giờ 30 ngày tới (`ensure-week`). `[VERIFIED]`
- Cron Worker chạy hằng ngày lúc 00:10 giờ Việt Nam (lịch cron `10 17 * * *` UTC) để sinh trước 7 ngày khung giờ cho các lịch đang bật. `[VERIFIED]`

## 2. Why

- Giảm công nhập tay khung giờ lặp lại mỗi ngày/tuần; đảm bảo sân luôn có khung giờ mở bán trước nhiều ngày. `[INFERRED]`
- Cho phép giá và giờ mở cửa khác nhau theo từng thứ trong tuần. `[VERIFIED]` (mô hình `days`) 

## 3. Who

- `VENUE_OWNER` sở hữu sân (route `/courts/*` yêu cầu auth + role + trusted origin). `[VERIFIED]`
- Hệ thống (Worker `scheduled`) gọi `generateScheduledCourtSlots`; Node runtime không có cron. `[VERIFIED]`

## 4. When

- Khi chủ sân thiết lập lịch hoặc bấm sinh khung giờ tuần; khi vào trang lần đầu nếu muốn tạo nhanh lịch mặc định. `[VERIFIED]`
- Hằng ngày 00:10 giờ VN bởi Worker cron để duy trì cửa sổ 7 ngày. `[VERIFIED]`

## 5. UX/Usage

- `/doi-tac/lich-trong-bao-tri`: chọn sân, bật tắt lịch; thêm ngày trong tuần với giờ mở/đóng, thời lượng, giá; nhập ngày đóng cửa; nút sinh khung giờ tuần; xem khung giờ đã sinh trên lưới lịch. `[VERIFIED]`
- Thông báo lỗi validation hiển thị cạnh trường (ví dụ lịch bật nhưng không có ngày, giờ đóng ≤ mở, thời lượng ngoài 15–240). `[VERIFIED]`

## 6. Business Rules

1. `PUT /courts/:courtId/schedule`: `enabled` boolean; `days` tối đa 7, `dayOfWeek` nguyên 0..6 không trùng; mỗi ngày `openTime` `HH:MM` 00:00–23:59, `closeTime` `HH:MM`/`24:00` và **lớn hơn `openTime`**, `durationMinutes` nguyên 15–240, `price` nguyên dương ≤ 9.999.999.999; `closedDates` tối đa 366, mỗi phần tử ngày hợp lệ không trùng; khi `enabled = true` phải có ít nhất 1 ngày. `[VERIFIED]`
2. Giờ mở/đóng của từng ngày lịch phải nằm trong giờ mở/đóng của cụm sân (service kiểm tra theo `venues.open_time`/`close_time`). `[VERIFIED]`
3. `POST /courts/:courtId/slots/auto-week`: `{ startDate?, days = 7 }`, `days` nguyên 1..7; `startDate` mặc định là **hôm nay theo giờ VN**; sân phải có lịch đang `enabled` và hợp lệ; ngày trong `closedDates` không sinh slot. `[VERIFIED]`
4. Sinh slot theo từng ngày: từ `openTime` đến `closeTime`, mỗi khung dài `durationMinutes`, giá `price`; nếu thời lượng không chia hết khoảng mở cửa, phần dư cuối ngày không sinh khung vượt `closeTime`. `[VERIFIED]` (thuật toán lặp bước thời lượng)
5. Sinh slot **bỏ qua khung giờ đã tồn tại** (cùng sân, thời gian bắt đầu) để tránh trùng; slot đã khóa/đã đặt không bị ghi đè. `[VERIFIED]`
6. `POST /courts/slots/ensure-week`: áp dụng cho mọi sân thuộc cụm sân của chủ sân chưa có lịch (tạo lịch mặc định 7 ngày, 00:00–24:00, 30 phút, 100.000đ), sau đó đảm bảo khung giờ cho **30 ngày** tới (từ hôm nay VN). Không tạo lại lịch đã có. `[VERIFIED]`
7. Cron `generateScheduledCourtSlots`: chỉ chạy khi `event.cron === "10 17 * * *"`, sinh khung giờ cho 7 ngày tới (hôm nay + 6 ngày theo giờ VN) cho các lịch đang bật, bỏ qua ngày đóng cửa và slot trùng. `[VERIFIED]`
8. Thời lượng 15–240 phút; giá slot luôn là số nguyên VND dương. `[VERIFIED]`
9. Khi sửa lịch, các slot đã sinh trước đó **không tự xóa/đổi**; lịch mới chỉ ảnh hưởng lần sinh tiếp theo. `[VERIFIED]` (không thấy cơ chế đồng bộ ngược trong service/repository)

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Chủ sân cấu hình lịch tuần"] --> B["PUT /courts/:courtId/schedule"]
  B --> C{"Validate: days, giờ, duration, price, closedDates, venue hours?"}
  C -- Sai --> E400["400 Validation failed"]
  C -- Đúng --> D["Lưu court_schedules"]
  D --> E["POST /courts/:courtId/slots/auto-week (startDate?, days 1..7)"]
  E --> F["Sinh slot chưa tồn tại, bỏ ngày đóng cửa"]
  G["Cron 00:10 VN hằng ngày"] --> H["generateScheduledCourtSlots: 7 ngày tới"]
  H --> F
  F --> I["Slot hiển thị công khai khi không khóa/chưa đặt (VD-01)"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/venue/courts/courts.routes.ts](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts) | Route schedule, auto-week, ensure-week | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.schema.ts](../../../../apps/backend/src/modules/venue/courts/courts.schema.ts) | `courtScheduleSchema`, `autoGenerateWeekSlotsSchema` | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.service.ts](../../../../apps/backend/src/modules/venue/courts/courts.service.ts) | Lưu lịch, sinh slot tuần/ensure-week, cron generator | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/courts.repository.ts](../../../../apps/backend/src/modules/venue/courts/courts.repository.ts) | Truy vấn/ghi `court_schedules`, `court_slots` | `[VERIFIED]` |
| [apps/backend/src/worker.ts](../../../../apps/backend/src/worker.ts) | `scheduled` chọn cron `10 17 * * *` gọi sinh lịch | `[VERIFIED]` |
| [apps/backend/wrangler.jsonc](../../../../apps/backend/wrangler.jsonc) | Khai báo cron `* * * * *` và `10 17 * * *` | `[VERIFIED]` |
| [apps/frontend/src/pages/partner/PartnerAvailabilityMaintenance.tsx](../../../../apps/frontend/src/pages/partner/PartnerAvailabilityMaintenance.tsx) | UI lịch & bảo trì | `[VERIFIED]` |
| [apps/frontend/src/lib/courts-api.ts](../../../../apps/frontend/src/lib/courts-api.ts) | Client schedule/slots | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `court_schedules` | `court_id` (unique), `enabled`, `days` (JSON), `closed_dates` (JSON), `updated_at` | Cấu hình lịch tuần theo sân |
| `court_slots` | `id`, `court_id`, `starts_at`, `ends_at`, `price`, `locked_at` | Khung giờ được sinh; chống trùng theo sân + thời gian bắt đầu |
| `courts` / `venues` | `status`, `open_time`, `close_time`, `owner_user_id` | Điều kiện sở hữu và giờ mở cửa |

Lịch lưu dạng JSON trong `court_schedules`; slot sinh tuần tự theo ngày VN; cron dùng cùng hàm sinh với API. `[VERIFIED]`

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /courts/:courtId/schedule` | VENUE_OWNER | `{}` → `{ schedule }` | Sân không thuộc chủ sân → 404 |
| `PUT /courts/:courtId/schedule` | VENUE_OWNER + trusted origin | `courtScheduleSchema` → `{ schedule }` | 400 validation/giờ mở cửa |
| `POST /courts/:courtId/slots/auto-week` | VENUE_OWNER + trusted origin | `{ startDate?, days? }` → kết quả sinh slot | 400 nếu lịch chưa bật/không hợp lệ; 404 |
| `POST /courts/slots/ensure-week` | VENUE_OWNER + trusted origin | `{}` → kết quả tạo lịch mặc định + 30 ngày slot | Idempotent cho lịch đã có |
| Cron `10 17 * * *` | Worker scheduled | Sinh 7 ngày tới mỗi ngày | Không chạy trên Node `server.ts` |

Không gọi dịch vụ ngoài, không tạo notification khi sinh slot lỗi (lỗi được log ở cron/service). `[VERIFIED]` một phần (`[UNKNOWN]` chi tiết log cron).

## 11. Exceptions / Edge Cases

- `enabled = true` và `days = []` → 400. `[VERIFIED]`
- `dayOfWeek` trùng hoặc ngoài 0..6 → 400; `durationMinutes` ngoài 15–240 → 400. `[VERIFIED]`
- `closeTime <= openTime` → 400; giờ lịch vượt giờ cụm sân → lỗi nghiệp vụ (400). `[VERIFIED]`
- `closedDates` trùng >366 hoặc ngày không hợp lệ → 400. `[VERIFIED]`
- `auto-week` khi lịch tắt/chưa có lịch → 400/409 (service từ chối); `startDate` quá khứ? — service sinh theo startDate yêu cầu hợp lệ (kiểm tra lịch); ngày đã qua có thể bị bỏ qua hoặc vẫn sinh tùy điều kiện, xem `[UNKNOWN]` chi tiết với startDate quá khứ. `[VERIFIED]` ngày mặc định là hôm nay.
- Chạy auto-week nhiều lần: slot trùng thời gian bắt đầu được bỏ qua, không nhân đôi. `[VERIFIED]`
- Sân không có lịch: `GET schedule` trả lịch rỗng/mặc định (theo repository/service, không có lỗi). `[VERIFIED]`
- Cron chạy khi DB lỗi: lỗi được Worker log/throw tùy handler; người dùng không nhận thông báo. `[NOT VERIFIED]` runtime
- Slot sinh vào ngày đóng cửa → không tạo; ngày lịch sử được thêm sau khi slot đã sinh không xóa slot cũ. `[VERIFIED]` (không có xóa ngược)

## 12. Dependencies / Impact

- Phụ thuộc [VO-02](./vo-02-venue-management.md) (giờ mở cửa, quyền sở hữu) và [VO-03](./vo-03-courts-formats-pricing.md) (sân con).
- Kết quả slot nuôi [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md), [VD-02](../venue-discovery/vd-02-direct-booking.md), [MT-01](../matches-teams/mt-01-match-creation.md), [VO-05](./vo-05-manual-slots-locks.md), [VO-06](./vo-06-owner-bookings.md), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md).
- Thay đổi lịch không hồi tố slot đã sinh; xóa/sửa sân ảnh hưởng lịch đi kèm.
- Cron phụ thuộc [OI-01](../operations-integrations/oi-01-platform-runtime-guards-cron.md) và cấu hình `wrangler.jsonc`.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/court-schedule-unit.test.mjs](../../../../apps/backend/test/court-schedule-unit.test.mjs) | Validate lịch tuần, sinh khung giờ, ngày đóng cửa | Có trong bộ 24 test |
| [apps/backend/test/courts.test.mjs](../../../../apps/backend/test/courts.test.mjs) | API lịch/slot/ensure-week | Có trong bộ 24 test |
| [apps/backend/test/account-venue-completion.test.mjs](../../../../apps/backend/test/account-venue-completion.test.mjs) | Luồng tạo sân + slot ban đầu | Có trong bộ 24 test |
| [apps/backend/test/court-schedule-unit.test.mjs](../../../../apps/backend/test/court-schedule-unit.test.mjs) | Thuật toán sinh theo bước thời lượng | Có trong bộ 24 test |
| Chạy cron thực tế trên Cloudflare | Chỉ đọc `worker.ts`/`wrangler.jsonc` | `[NOT VERIFIED]` live |

## 14. Limitations / Future

- Không tự đồng bộ/xóa slot cũ khi đổi lịch; chủ sân phải tự chỉnh khung giờ thủ công ([VO-05](./vo-05-manual-slots-locks.md)). `[VERIFIED]`
- Node server không có cron; môi trường chạy Node phải gọi `ensure-week`/`auto-week` hoặc tự lên lịch ngoài. `[VERIFIED]`
- Lịch chỉ theo tuần lặp lại + danh sách ngày đóng cửa, chưa có giá đặc biệt theo ngày lễ/giờ vàng ngoài cấu hình từng ngày trong tuần. `[VERIFIED]`
- `ensure-week` dùng giá mặc định 100.000đ/30 phút; chủ sân cần sửa lại giá nếu muốn khác. `[VERIFIED]`
- Không có thông báo/audit khi lịch thay đổi; không có lịch sử phiên bản lịch. `[VERIFIED]`

## 15. References

- Mã: [courts.routes.ts](../../../../apps/backend/src/modules/venue/courts/courts.routes.ts), [courts.schema.ts](../../../../apps/backend/src/modules/venue/courts/courts.schema.ts), [courts.service.ts](../../../../apps/backend/src/modules/venue/courts/courts.service.ts), [courts.repository.ts](../../../../apps/backend/src/modules/venue/courts/courts.repository.ts), [worker.ts](../../../../apps/backend/src/worker.ts), [wrangler.jsonc](../../../../apps/backend/wrangler.jsonc).
- UI: [PartnerAvailabilityMaintenance.tsx](../../../../apps/frontend/src/pages/partner/PartnerAvailabilityMaintenance.tsx), [courts-api.ts](../../../../apps/frontend/src/lib/courts-api.ts).
- Liên quan: [VO-03](./vo-03-courts-formats-pricing.md), [VO-05](./vo-05-manual-slots-locks.md), [OI-01](../operations-integrations/oi-01-platform-runtime-guards-cron.md).
- Tài liệu: [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md), [07-trien-khai-van-hanh-ci-cd.md](../../../technical/07-trien-khai-van-hanh-ci-cd.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Lịch tuần validate days/duration/price/closedDates/venue hours | `courts.schema.ts`, `courts.service.ts` | Verified | 2026-12-30 |
| `auto-week` mặc định hôm nay VN, 1–7 ngày, bỏ slot trùng/ngày đóng | `courts.schema.ts`, `courts.service.ts`, `courts.repository.ts` | Verified | 2026-12-30 |
| Cron Worker `10 17 * * *` sinh 7 ngày tới; Node không có cron | `worker.ts`, `wrangler.jsonc`, `server.ts` | Verified | 2026-12-30 |
| `ensure-week` tạo lịch mặc định 30 ngày/30 phút/100.000đ | `courts.service.ts` | Verified | 2026-12-30 |
| Cron chạy đúng giờ trên Cloudflare production | Chưa quan sát log live | Not Verified | 2026-12-30 |
