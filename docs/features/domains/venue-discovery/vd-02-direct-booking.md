# VD-02 — Đặt sân trực tiếp & trạng thái đặt sân

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Khám phá sân & Đặt sân trực tiếp](./overview.md) |
| Implementation | Partially Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `PLAYER` đã đăng nhập |
| Lối vào UI | `/dat-san-chon-khung-gio`, `/nguoi-choi/trang-thai-dat-san`, `/booking`? (route cụ thể: `/dat-san-chon-khung-gio`) |
| API chính | `POST /bookings/direct`, `GET /players/bookings`, `GET /court-slots` |
| Dữ liệu | `court_slots`, `court_bookings`, `venues`, `courts`, `sports`, `notifications` |
| Phụ thuộc ngoài | Không (không dùng PayOS) |

## 1. What

Người chơi chọn một khung giờ còn trống của sân đối tác và tạo lượt đặt **trực tiếp** (`bookingType = DIRECT`, `status = CONFIRMED`, `paymentStatus = UNCOLLECTED`, `paymentMethod = null`, `depositAmount = 0`). Hệ thống khóa slot, chống trùng bằng transaction + partial unique index, tạo thông báo cho người đặt và chủ sân, và cho phép người chơi xem các lượt đặt của mình qua `/players/bookings` (UI `/nguoi-choi/trang-thai-dat-san`). **Chưa có thanh toán trực tuyến cho lượt đặt trực tiếp**; tiền được chủ sân thu thủ công/xử lý ngoài luồng (`VO-06`). `[VERIFIED]`

## 2. Why

- Cho phép người chơi giữ sân ngay lập tức mà không cần tạo đội/trận hay chờ chủ sân duyệt. `[INFERRED]`
- Tách luồng "đặt sân thuần" khỏi luồng "tìm người chơi cùng" (match) giúp chủ sân quản lý hai loại lượt đặt khác nhau (`DIRECT`/`GUEST`/`MATCH`). `[VERIFIED]` (bookingType)

## 3. Who

- Chỉ `PLAYER` được gọi `POST /bookings/direct`; vai trò khác (`VENUE_OWNER`, `ADMIN`) nhận `403 "Permission denied"`. `[VERIFIED]`
- Người xem lượt đặt của mình: `PLAYER` qua `GET /players/bookings` (service yêu cầu role PLAYER). `[VERIFIED]`
- Chủ sân xem/xử lý các lượt này ở [VO-06](../venue-owner/vo-06-owner-bookings.md) (`GET /bookings`, `POST /bookings/:id/*`). `[VERIFIED]`

## 4. When

- Khi người chơi đã đăng nhập, chọn một slot còn trống trên chi tiết sân (`VD-01`) và gửi yêu cầu đặt. `[VERIFIED]`
- Có thể đặt bất kỳ lúc nào nếu slot chưa bắt đầu, chưa bị khóa, chưa có booking hiệu lực. `[VERIFIED]`

## 5. UX/Usage

- `/dat-san-chon-khung-gio`: chọn ngày/sân/khung giờ; client kiểm tra UUID slot, gọi `POST /bookings/direct`, kỳ vọng response `booking.status = CONFIRMED`, `paymentStatus = UNCOLLECTED`; nếu trả khác coi là lỗi dữ liệu. `[VERIFIED]`
- `/nguoi-choi/trang-thai-dat-san`: hiển thị các lượt đặt sân của người chơi (`GET /players/bookings`), trạng thái thanh toán thủ công. `[VERIFIED]`
- Sau khi đặt thành công, backend trả thông tin slot/sân/giá và tạo notification `BOOKING_CONFIRMED` với `targetUrl` cho người chơi (`/nguoi-choi/trang-thai-dat-san?bookingId=...`) và cho chủ sân (`/doi-tac/chi-tiet-luot-dat?bookingId=...`). `[VERIFIED]`
- Không có bước thanh toán trong UI cho direct booking; trạng thái `UNCOLLECTED` được chủ sân cập nhật khi thu tiền (xem VO-06). `[VERIFIED]`

## 6. Business Rules

1. Actor phải là `PLAYER`; gọi bởi chủ sân/admin → 403. `[VERIFIED]`
2. Body phải khớp `{ courtSlotId: uuid }` (schema strict); sai → 400 `"Validation failed"`. `[VERIFIED]`
3. Trong transaction: khóa dòng slot `FOR UPDATE` và khóa chia sẻ venue `FOR SHARE` để tuần tự hóa việc sửa slot/đặt chỗ. `[VERIFIED]`
4. Slot phải tồn tại (404 `"Court slot not found"`); venue `ACTIVE`, court `ACTIVE`, không `lockedAt`, môn đang hoạt động thuộc 3 môn hỗ trợ, `startsAt > now`, nằm trong giờ mở cửa; nếu không → 409 `"Court slot is not available"`. `[VERIFIED]`
5. Giá slot phải là số nguyên dương an toàn `≤ 9.999.999.999`; nếu không → 409 `"Court slot price is invalid"`. `[VERIFIED]`
6. Tạo `court_bookings`: `booked_by_user_id = player`, `booking_type = DIRECT`, `status = CONFIRMED`, `total_price = slot.price`, `deposit_amount = 0`, `payment_method = null`, `payment_status = UNCOLLECTED`. `[VERIFIED]`
7. Chống trùng: partial unique index trên `court_bookings(court_slot_id)` cho các booking hiệu lực + `onConflictDoNothing()` → nếu đã có booking → 409 `"Court slot is already booked"`. `[VERIFIED]`
8. Tạo notification `BOOKING_CONFIRMED` cho người đặt và chủ sân (nếu khác người đặt); dedupe key theo booking id + vai trò; entity `BOOKING`, `courtBookingId`. `[VERIFIED]`
9. Không tạo bản ghi thanh toán (`match_payments`/`wallet_transactions`) và không cộng/trừ ví. `[VERIFIED]`
10. Lượt đặt trực tiếp **không** xuất hiện trong bảng kê đối soát doanh thu (`PR-01` chỉ tính `booking_type = MATCH`). `[VERIFIED]`
11. `GET /players/bookings` trả danh sách lượt đặt của chính người chơi, có thể lọc `bookingId`; không lộ dữ liệu người khác. `[VERIFIED]` (theo repository pattern)

## 7. End-to-End Workflow

```mermaid
sequenceDiagram
  participant P as Người chơi
  participant FE as Frontend
  participant API as POST /bookings/direct
  participant DB as PostgreSQL
  P->>FE: Chọn slot còn trống
  FE->>API: { courtSlotId }
  API->>DB: Transaction: lock slot FOR UPDATE, venue FOR SHARE
  API->>API: Kiểm tra venue/court/sport ACTIVE, slot hợp lệ
  API->>DB: INSERT court_bookings (DIRECT, CONFIRMED, UNCOLLECTED)
  alt Slot đã có booking
    DB-->>API: conflict / không returning
    API-->>FE: 409 Court slot is already booked
  else Thành công
    API->>DB: INSERT notifications cho player + owner
    API-->>FE: 201 { booking }
  end
  API-->>FE: (dispatch FCM bất đồng bộ nếu có cấu hình)
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/venue/direct-bookings/direct-bookings.routes.ts](../../../../apps/backend/src/modules/venue/direct-bookings/direct-bookings.routes.ts) | Mount `POST /bookings/direct`, auth + trusted origin, dispatch push | `[VERIFIED]` |
| [apps/backend/src/modules/venue/direct-bookings/direct-bookings.schema.ts](../../../../apps/backend/src/modules/venue/direct-bookings/direct-bookings.schema.ts) | Validate `courtSlotId` | `[VERIFIED]` |
| [apps/backend/src/modules/venue/direct-bookings/direct-bookings.service.ts](../../../../apps/backend/src/modules/venue/direct-bookings/direct-bookings.service.ts) | Kiểm tra role PLAYER, gọi repository | `[VERIFIED]` |
| [apps/backend/src/modules/venue/direct-bookings/direct-bookings.repository.ts](../../../../apps/backend/src/modules/venue/direct-bookings/direct-bookings.repository.ts) | Transaction khóa slot, kiểm tra điều kiện, insert booking + notifications | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/venue-hours.ts](../../../../apps/backend/src/modules/venue/courts/venue-hours.ts) | `isWithinVenueHours` | `[VERIFIED]` |
| [apps/backend/src/db/schema/venue/bookings.ts](../../../../apps/backend/src/db/schema/venue/bookings.ts) | Schema `court_bookings`, partial unique index | `[VERIFIED]` |
| [apps/frontend/src/lib/public-venues-api.ts](../../../../apps/frontend/src/lib/public-venues-api.ts) | `createDirectBooking` | `[VERIFIED]` |
| [apps/frontend/src/pages/public/VenueBookingSelectTimeSlot.tsx](../../../../apps/frontend/src/pages/public/VenueBookingSelectTimeSlot.tsx), [apps/frontend/src/pages/player/VenueBookingStatus.tsx](../../../../apps/frontend/src/pages/player/VenueBookingStatus.tsx) | UI chọn slot & trạng thái đặt sân | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `court_slots` | `id`, `court_id`, `starts_at`, `ends_at`, `price`, `locked_at` | Slot được đặt; khóa dòng khi giao dịch |
| `court_bookings` | `id`, `court_slot_id`, `booked_by_user_id`, `booking_type='DIRECT'`, `status='CONFIRMED'`, `total_price`, `deposit_amount='0'`, `payment_method=NULL`, `payment_status='UNCOLLECTED'` | Bản ghi lượt đặt trực tiếp |
| `courts` / `venues` / `sports` | trạng thái, giờ mở cửa, `is_active` | Điều kiện khả dụng |
| `notifications` | `type=BOOKING_CONFIRMED`, `court_booking_id` | Thông báo cho 2 phía |

Partial unique index trên `court_bookings(court_slot_id)` (theo trạng thái hiệu lực) là chốt chặn cuối cùng chống hai người đặt cùng slot. `[VERIFIED]`

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `POST /bookings/direct` | Cookie + trusted origin + PLAYER | `{ courtSlotId }` → `201 { booking }` | 400/403/404/409; dispatch FCM sau khi trả |
| `GET /players/bookings?bookingId=` | Cookie + trusted origin + PLAYER | `{ bookings[] }` | Xem lượt đặt của tôi |
| `GET /court-slots` | Cookie (mọi vai trò) | Danh sách slot khả dụng cho match | Endpoint khác, phục vụ tạo trận (`MT-01`) |
| Event `BOOKING_CONFIRMED` | Tạo trong transaction | Notification + push FCM | Người chơi + chủ sân |

## 11. Exceptions / Edge Cases

- Slot không tồn tại → 404. `[VERIFIED]`
- Slot đã qua giờ/đang khóa/venue-court không ACTIVE/môn tắt/ngoài giờ mở cửa → 409 `"Court slot is not available"`. `[VERIFIED]`
- Hai người đặt đồng thời: một người thành công, người kia 409 nhờ khóa dòng + unique index. `[VERIFIED]` (cơ chế); có test `slot-lock`/`direct-venue-booking`.
- Giá slot 0/âm/lẻ/không an toàn → 409 `"Court slot price is invalid"`. `[VERIFIED]`
- Người dùng bị khóa/mất phiên → `requireAuth` 401 trước khi vào controller. `[VERIFIED]`
- `bookingId` query không phải UUID ở `/players/bookings`: controller dùng `parse` (không `safeParse`) nên có thể ném lỗi Zod → error handler trả 500 thay vì 400. `[VERIFIED]` (theo `player.controller.ts`; đây là điểm bất thường cần lưu ý)
- Slot bị chủ sân sửa/xóa đồng thời: khóa `FOR UPDATE`/`FOR SHARE` ngăn race; nếu xóa trước thì slot không tồn tại → 404. `[VERIFIED]` (theo transaction)
- Không có API hủy lượt đặt trực tiếp từ phía người chơi; hủy do chủ sân xử lý ở VO-06. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [VD-01](./vd-01-public-venue-map-slots.md) (dữ liệu slot), [VO-03](../venue-owner/vo-03-courts-formats-pricing.md)/[VO-05](../venue-owner/vo-05-manual-slots-locks.md), [VO-06](../venue-owner/vo-06-owner-bookings.md) (xử lý sau đặt), [NP-01](../notifications-platform/np-01-notification-center-fcm.md).
- Ảnh hưởng: slot bị chiếm sẽ biến mất khỏi VD-01; booking DIRECT bị chặn xóa sân/court (`VO-02`/`VO-03`); không ảnh hưởng doanh thu đối soát (PR-01).

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/direct-venue-booking.test.mjs](../../../../apps/backend/test/direct-venue-booking.test.mjs) | Đặt sân trực tiếp, quyền PLAYER, slot không khả dụng | Có trong bộ 24 test |
| [apps/backend/test/slot-lock.test.mjs](../../../../apps/backend/test/slot-lock.test.mjs) | Khóa slot, chống đặt trùng | Có trong bộ 24 test |
| [apps/backend/test/player-operations.test.mjs](../../../../apps/backend/test/player-operations.test.mjs) | Danh sách bookings của người chơi | Có trong bộ 24 test |
| Đọc mã repository/schema | Xác minh transaction, unique index, notification | Đã làm |
| E2E trình duyệt + thanh toán | Không có thanh toán cho luồng này | `[NOT IMPLEMENTED]` |

## 14. Limitations / Future

- **Chưa có thanh toán trực tuyến/tiền cọc cho direct booking**: `paymentStatus = UNCOLLECTED`, không có PayOS/wallet; toàn bộ thu tiền ngoài hệ thống hoặc chủ sân ghi nhận thủ công (VO-06). `[VERIFIED]`
- Chưa có API người chơi tự hủy/đổi lượt đặt trực tiếp; chưa có chính sách hoàn tiền cho DIRECT. `[VERIFIED]`
- Không có giới hạn số lượt đặt/người/ngày, không chống spam đặt giữ chỗ. `[VERIFIED]`
- Thông báo cho chủ sân không gửi nếu chủ sân chính là người đặt (chủ sân không thể gọi endpoint do role). `[VERIFIED]` (điều kiện `slot.ownerUserId !== actorId` luôn đúng với PLAYER)
- `GET /players/bookings` có thể trả 500 khi `bookingId` không phải UUID (xem mục 11) — đề xuất sửa validate (chưa làm).

## 15. References

- Mã: [direct-bookings module](../../../../apps/backend/src/modules/venue/direct-bookings/direct-bookings.repository.ts), [bookings schema](../../../../apps/backend/src/db/schema/venue/bookings.ts), [public-venues-api.ts](../../../../apps/frontend/src/lib/public-venues-api.ts).
- Liên quan: [VD-01](./vd-01-public-venue-map-slots.md), [VO-06](../venue-owner/vo-06-owner-bookings.md), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md).
- Tài liệu: [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Chỉ PLAYER gọi `POST /bookings/direct`; booking CONFIRMED/UNCOLLECTED | `direct-bookings.service.ts`, `direct-bookings.repository.ts` | Verified | 2026-12-30 |
| Khóa slot trong transaction + unique index chống trùng | `direct-bookings.repository.ts`, `bookings.ts` | Verified | 2026-12-30 |
| Không thanh toán online/không ghi nhận tiền cho DIRECT | Mã không gọi PayOS/wallet; `paymentStatus UNCOLLECTED` | Verified | 2026-12-30 |
| DIRECT không vào bảng kê đối soát (chỉ MATCH) | `revenue.repository.ts` | Verified | 2026-12-30 |
| Lỗi validate `bookingId` ở player bookings | `player.controller.ts` dùng `.parse` | Verified (source only) | 2026-12-30 |
