# VD-01 — Khám phá sân công khai, bản đồ & khung giờ

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Khám phá sân & Đặt sân trực tiếp](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | Khách, Người chơi |
| Lối vào UI | `/san-doi-tac`, `/chi-tiet-san`, `/ban-do-san-da-nang`, `/ban-do-san-khach`, `/dat-san-chon-khung-gio`, trang chủ |
| API chính | `GET /public/venues`, `GET /public/venues/:id?date=YYYY-MM-DD`, `POST /courts/location/resolve` (chủ sân) |
| Dữ liệu | `venues`, `courts`, `court_slots`, `court_bookings`, `sports` |
| Phụ thuộc ngoài | Nominatim (geocode), Leaflet + OSM tiles ở frontend, Cloudinary (URL ảnh do chủ sân cung cấp) |

## 1. What

- Tìm cụm sân công khai theo ngày (mặc định hôm nay giờ VN), môn, từ khóa (tên sân/địa chỉ), khu vực, khoảng giờ `from`–`to`; trả về số sân con, số khung giờ còn trống, giá thấp nhất, ảnh bìa, tọa độ, danh sách môn. `[VERIFIED]`
- Xem chi tiết một cụm sân đang `ACTIVE` kèm danh sách khung giờ còn trống của một ngày cụ thể (từ hôm nay trở đi). `[VERIFIED]`
- Hiển thị bản đồ sân Đà Nẵng/Người chơi (Leaflet + OSM) dựa trên tọa độ; hỗ trợ tìm địa điểm, Plus Code, kéo ghim để lấy tọa độ khi chủ sân tạo sân (backend `resolveVenueLocation`). `[VERIFIED]`
- Tự động geocode bù (lazy backfill) các cụm sân cũ chưa có tọa độ, tối đa 1 lượt gọi Nominatim mỗi request danh sách. `[VERIFIED]`

## 2. Why

- Giảm ma sát cho khách tìm sân trống nhanh theo thời gian thực tế và vị trí. `[INFERRED]`
- Bản đồ trực quan giúp chọn sân gần, đặc biệt ở khu vực Đà Nẵng mà dữ liệu mẫu hướng tới. `[INFERRED]` (dữ liệu seed và trung tâm bản đồ Đà Nẵng)
- Lưu tọa độ sau khi geocode tránh gọi dịch vụ công cộng lặp lại, tôn trọng giới hạn fair-use của Nominatim. `[VERIFIED]`

## 3. Who

- Không cần đăng nhập cho `GET /public/venues` và `GET /public/venues/:id`. `[VERIFIED]`
- `POST /courts/location/resolve` nằm trong nhóm route `/courts` yêu cầu `VENUE_OWNER` + trusted origin (dùng khi chủ sân nhập địa chỉ/chọn ghim trên bản đồ). `[VERIFIED]`
- Không có quyền đặc biệt nào khác; dữ liệu nhạy cảm (email/SĐT chủ sân) không được trả trong API công khai. `[VERIFIED]`

## 4. When

- Khi khách/chủ sân mở trang danh sách sân, bản đồ, chi tiết sân hoặc chọn khung giờ để đặt. `[VERIFIED]`
- Khi chủ sân tạo/cập nhật địa chỉ cụm sân mà chưa có tọa độ (`VO-02`). `[VERIFIED]`
- Geocode bù chạy trong request `GET /public/venues` khi gặp venue thiếu tọa độ. `[VERIFIED]`

## 5. UX/Usage

- `/san-doi-tac`: bộ lọc tên/địa chỉ, khu vực, môn, ngày, giờ; hiển thị danh sách thẻ sân kèm ảnh, môn, giá từ, số khung giờ trống; có lối sang bản đồ/chi tiết. `[VERIFIED]` (theo UI/API client)
- `/chi-tiet-san`: thông tin sân, môn, ảnh, địa chỉ, danh sách slot theo ngày; chọn slot để sang `/dat-san-chon-khung-gio` (đặt trực tiếp khi đăng nhập). `[VERIFIED]`
- `/ban-do-san-da-nang`, `/ban-do-san-khach`: bản đồ Leaflet với ghim sân; tìm kiếm, cập nhật vị trí. `/ban-do-san-da-nang` yêu cầu đăng nhập? — route công khai theo registry, cùng component bản đồ; phiên bản khách có prefix `-khach`. `[VERIFIED]`
- Trang chủ hiển thị ô tìm kiếm sân/môn và liên kết nhanh. `[VERIFIED]`

## 6. Business Rules

1. Query `GET /public/venues`: chỉ cho phép `search` (≤100 ký tự), `sport` ∈ {`BADMINTON`, `PICKLEBALL`, `FOOTBALL`}, `area` (≤120), `date` (YYYY-MM-DD hợp lệ), `from`/`to` (`HH:MM`, nếu có cả hai thì `from < to`); key lạ hoặc lặp key → 400. `[VERIFIED]`
2. Ngày mặc định = hôm nay theo `Asia/Ho_Chi_Minh`; danh sách lọc slot theo ngày đó (hoặc ngày truyền vào). `[VERIFIED]`
3. Venue đủ điều kiện công khai: `venues.status = ACTIVE`, `courts.status = ACTIVE`, `sports.is_active = true`, mã môn thuộc 3 môn hỗ trợ. `[VERIFIED]`
4. Slot đủ điều kiện: `startsAt > now`, `startsAt` trong ngày, không `lockedAt`, nằm trong giờ mở cửa (`slotWithinVenueHours`), giá `> 0`, nguyên, `≤ 9.999.999.999`, không có booking `PENDING_APPROVAL`/`APPROVED`/`CONFIRMED`. `[VERIFIED]`
5. `from`/`to` lọc theo giờ trong ngày VN: `startsAt >= timeOnDay(from)` và `endsAt <= timeOnDay(to)`. `[VERIFIED]`
6. Danh sách trả tối đa 100 venue, sắp xếp theo tên sân; `minPrice` = giá thấp nhất trong các slot thỏa (0 nếu không có slot); `sports` sắp theo code. `[VERIFIED]`
7. `GET /public/venues/:id`: `date` bắt buộc; nếu ngày đã kết thúc (theo giờ VN) → `400 "Date must be today or future"`; venue không tồn tại/không ACTIVE → `404 "Venue not found"`; không trả môn ngoài 3 môn hỗ trợ. `[VERIFIED]`
8. Geocode: gọi Nominatim `jsonv2` (accept-language vi, country vn), timeout 8 giây, tuần tự hóa để giữ ≥1,1 giây giữa các request; thất bại trả `null` và API vẫn tiếp tục. `[VERIFIED]`
9. `resolveVenueLocation` nhận `{ query }` hoặc `{ latitude, longitude }`; hỗ trợ địa chỉ thường và Plus Code (mã rút gọn cần thêm khu vực/thành phố); chỉ chấp nhận kết quả `country_code = vn`; không xác định được → 422. `[VERIFIED]`
10. Ảnh bìa sân trả qua `imageUrl` (URL Cloudinary nếu chủ sân đã upload); không có ảnh → `null`. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Khách mở /san-doi-tac"] --> B["GET /public/venues?date=&sport=&area=&from=&to="]
  B --> C["Backend lọc venue ACTIVE + slot hợp lệ"]
  C --> D{"Venue thiếu tọa độ?"}
  D -- Có --> E["Geocode Nominatim (tối đa 1/request) + lưu best-effort"]
  D -- Không --> F["Trả danh sách (tối đa 100)"]
  E --> F
  F --> G["Khách chọn sân"]
  G --> H["GET /public/venues/:id?date="]
  H --> I["Hiển thị chi tiết + slot"]
  I --> J["Chọn slot -> /dat-san-chon-khung-gio"]
  J --> K["POST /bookings/direct (VD-02)"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/public/public-venues/public-venues.routes.ts](../../../../apps/backend/src/modules/public/public-venues/public-venues.routes.ts) | Route list/detail, validate query chặt | `[VERIFIED]` |
| [apps/backend/src/modules/public/public-venues/public-venues.schema.ts](../../../../apps/backend/src/modules/public/public-venues/public-venues.schema.ts) | Zod filter, `vietnamDay` | `[VERIFIED]` |
| [apps/backend/src/modules/public/public-venues/public-venues.service.ts](../../../../apps/backend/src/modules/public/public-venues/public-venues.service.ts) | Default ngày VN, backfill geocode, kiểm tra quá khứ | `[VERIFIED]` |
| [apps/backend/src/modules/public/public-venues/public-venues.repository.ts](../../../../apps/backend/src/modules/public/public-venues/public-venues.repository.ts) | SQL danh sách/chi tiết/slot | `[VERIFIED]` |
| [apps/backend/src/geocoding.ts](../../../../apps/backend/src/geocoding.ts) | Nominatim queue, geocode/reverse/Plus Code helpers | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/venue-location.service.ts](../../../../apps/backend/src/modules/venue/courts/venue-location.service.ts) | Resolve địa chỉ/toạ độ/Plus Code | `[VERIFIED]` |
| [apps/backend/src/modules/venue/courts/venue-hours.ts](../../../../apps/backend/src/modules/venue/courts/venue-hours.ts) | Điều kiện slot nằm trong giờ mở cửa | `[VERIFIED]` |
| [apps/frontend/src/lib/public-venues-api.ts](../../../../apps/frontend/src/lib/public-venues-api.ts) | Client validate/fetch danh sách, chi tiết, tạo direct booking | `[VERIFIED]` |
| [apps/frontend/src/lib/venue-map.ts](../../../../apps/frontend/src/lib/venue-map.ts), [apps/frontend/src/pages/public/DaNangVenueMap.tsx](../../../../apps/frontend/src/pages/public/DaNangVenueMap.tsx), [VenueMapPage.tsx](../../../../apps/frontend/src/pages/public/VenueMapPage.tsx), [VenueDetails.tsx](../../../../apps/frontend/src/pages/public/VenueDetails.tsx), [PartnerVenues.tsx](../../../../apps/frontend/src/pages/public/PartnerVenues.tsx) | UI bản đồ/danh sách/chi tiết | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `venues` | `id`, `name`, `address`, `area_name`, `city`, `latitude`, `longitude`, `image_url`, `open_time`, `close_time`, `status` | Nguồn cụm sân công khai; tọa độ có thể NULL và được backfill |
| `courts` | `id`, `venue_id`, `sport_id`, `name`, `status` | Chỉ sân ACTIVE |
| `court_slots` | `id`, `court_id`, `starts_at`, `ends_at`, `price`, `locked_at` | Khung giờ còn trống |
| `court_bookings` | `court_slot_id`, `status` | Loại slot đã có booking hiệu lực |
| `sports` | `code`, `name`, `is_active` | Lọc môn hỗ trợ/đang bật |

Luồng tọa độ: tạo/sửa sân có thể gửi `latitude/longitude` hoặc để backend geocode; dữ liệu cũ được backfill lazy 1 venue/request; frontend dùng `latitude/longitude` để đặt marker Leaflet. `[VERIFIED]`

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /public/venues` | Công khai | Query `search,sport,area,date,from,to` → `{ date, venues[] }` | 400 query sai; 503 nếu thiếu DB |
| `GET /public/venues/:id` | Công khai | `?date=YYYY-MM-DD` → `{ date, venue: { ..., slots[] } }` | 400 id/date sai; 404; 400 ngày quá khứ |
| `POST /courts/location/resolve` | VENUE_OWNER + trusted origin | `{ query }` hoặc `{ latitude, longitude }` → `{ latitude, longitude, address, areaName, city }` | 422 không xác định được địa điểm VN |
| `GET /public/sports` | Công khai | Cấu hình môn cho UI | Xem [NP-02](../notifications-platform/np-02-platform-settings-maintenance.md) |
| Tích hợp Nominatim | Gọi từ backend | Search + reverse, country VN, timeout 8s | Không có cache ngoài DB; lỗi bị nuốt và trả null |

Không có event/thông báo nào được tạo bởi các API đọc công khai. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- `date` không đúng lịch (ví dụ `2026-02-30`) → 400 invalid calendar date. `[VERIFIED]`
- `from`/`to` cùng có và `from >= to` → 400 validation. `[VERIFIED]`
- Không có sân/slot: `venues: []` hoặc `venue.slots: []`, không lỗi. `[VERIFIED]`
- Slot đã qua giờ hiện tại, bị khóa, ngoài giờ mở cửa, giá 0/không nguyên/quá lớn: bị loại khỏi công khai. `[VERIFIED]`
- Nominatim timeout/lỗi/rate-limit: geocode bù trả null (venue không tọa độ vẫn xuất hiện); `resolveVenueLocation` trả 422 nếu không có kết quả. `[VERIFIED]`
- Plus Code rút gọn thiếu locality → 422 với hướng dẫn cụ thể. `[VERIFIED]`
- `DB` thiếu → 503 `Database not configured` (qua `withDb`). `[VERIFIED]` (theo middleware/client pattern)
- Venue có ảnh Cloudinary bị xóa trực tiếp trên Cloudinary: URL ảnh hỏng trên UI, backend không kiểm tra. `[INFERRED]`

## 12. Dependencies / Impact

- Phụ thuộc dữ liệu do [VO-02](../venue-owner/vo-02-venue-management.md)/[VO-03](../venue-owner/vo-03-courts-formats-pricing.md)/[VO-04](../venue-owner/vo-04-schedule-auto-slots.md)/[VO-05](../venue-owner/vo-05-manual-slots-locks.md) tạo; kết nối sang [VD-02](./vd-02-direct-booking.md).
- Thay đổi điều kiện `ACTIVE`/giá/khóa slot ảnh hưởng trực tiếp kết quả công khai; thay đổi geocoding ảnh hưởng bản đồ và tạo sân.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/public-venues.test.mjs](../../../../apps/backend/test/public-venues.test.mjs) | Danh sách/chi tiết, lọc slot, ngày giờ, lỗi query | Có trong bộ 24 test |
| [apps/backend/test/venue-location.test.mjs](../../../../apps/backend/test/venue-location.test.mjs) | Resolve địa chỉ, Plus Code, reverse geocode | Có trong bộ 24 test |
| [apps/backend/test/public-sports.test.mjs](../../../../apps/backend/test/public-sports.test.mjs) | Cấu hình môn công khai | Có trong bộ 24 test |
| Đọc mã service/repository/geocoding | Xác minh SQL, fair-use queue, max geocode | Đã làm |
| Gọi Nominatim/Leaflet live | Phụ thuộc mạng ngoài | `[NOT VERIFIED]` trong đợt này |

## 14. Limitations / Future

- Không có lọc theo khoảng cách/bán kính từ vị trí người dùng ở backend; bản đồ chỉ hiển thị các venue trả về (tối đa 100) và lọc phiá client. `[VERIFIED]`
- Không có phân trang; quá 100 sân sẽ bị cắt. `[VERIFIED]`
- Geocode bù chỉ 1 venue/request: danh sách nhiều venue thiếu tọa độ cần nhiều lần tải mới đủ. `[VERIFIED]`
- Phụ thuộc fair-use Nominatim công cộng; khi scale cần dịch vụ geocode riêng/cache. `[INFERRED]`
- Không cache HTTP/CDN cho API công khai; mỗi request truy vấn DB (và có thể gọi Nominatim). `[VERIFIED]`
- Không có API công khai xem đánh giá sân trong chi tiết sân (đánh giá công khai là endpoint riêng `/reviews/public` gắn `match_reviews`, không gắn venue). `[VERIFIED]`

## 15. References

- Mã: [public-venues module](../../../../apps/backend/src/modules/public/public-venues/public-venues.routes.ts), [geocoding.ts](../../../../apps/backend/src/geocoding.ts), [venue-location.service.ts](../../../../apps/backend/src/modules/venue/courts/venue-location.service.ts), [public-venues-api.ts](../../../../apps/frontend/src/lib/public-venues-api.ts).
- Liên quan: [VD-02](./vd-02-direct-booking.md), [VO-02](../venue-owner/vo-02-venue-management.md), [VO-05](../venue-owner/vo-05-manual-slots-locks.md), [OI-03](../operations-integrations/oi-03-external-integrations-cicd.md).
- Tài liệu: [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md), [06-tich-hop-ben-ngoai.md](../../../technical/06-tich-hop-ben-ngoai.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Danh sách sân chỉ gồm venue/court/môn ACTIVE và slot hợp lệ | `public-venues.repository.ts`, `venue-hours.ts` | Verified | 2026-12-30 |
| Ngày mặc định hôm nay VN; chi tiết từ chối ngày quá khứ | `public-venues.service.ts` | Verified | 2026-12-30 |
| Backfill geocode tối đa 1 venue/request, lỗi không chặn | `public-venues.service.ts`, `geocoding.ts` | Verified | 2026-12-30 |
| Hỗ trợ Plus Code khi chủ sân resolve địa điểm | `venue-location.service.ts`, `geocoding.ts` | Verified | 2026-12-30 |
| Chất lượng bản đồ/tile OSM trên trình duyệt thật | Chưa chạy E2E | Not Verified | 2026-12-30 |
