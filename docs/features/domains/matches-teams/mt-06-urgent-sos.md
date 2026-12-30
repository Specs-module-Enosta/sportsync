# MT-06 — SOS tìm người chơi gấp

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Trận đấu, đội & cộng tác](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `PLAYER` (đội trưởng/chủ đội tạo tin), khách/người chơi xem công khai |
| Lối vào UI | `/nguoi-choi/dang-tim-nguoi-gap-sos`, `/tim-nguoi-gap-sos`, `/tim-nguoi-gap-sos-khach` |
| API chính | `GET /players/sos`, `POST /players/sos`, `POST /players/sos/:id/close`, `GET /public/sos` |
| Dữ liệu | `urgent_player_requests`, `match_rooms`, `match_participants`, `court_bookings`, `court_slots`, `sports` |
| Phụ thuộc ngoài | Không |

## 1. What

- Chủ đội/người chơi tạo tin SOS cho một trận đang mở để tìm thêm người gấp: số người cần (1–10) và bán kính tìm kiếm (2/5/10 km). `[VERIFIED]`
- Tin SOS đang `OPEN` của trận đủ điều kiện công khai được hiển thị trên trang tìm người gấp (kể cả khách) và qua `GET /public/sos`; người chơi đăng nhập có thể vào trận để tham gia như bình thường ([MT-02](./mt-02-match-discovery-join-waitlist.md)). `[VERIFIED]`
- Người tạo/chủ đội có thể đóng tin SOS (`POST /players/sos/:id/close`); danh sách SOS của tôi xem qua `GET /players/sos`. `[VERIFIED]`
- Tin SOS tự động không còn hiển thị khi trận đầy/qua cutoff/đã bắt đầu/bị hủy hoặc bị ẩn (nhờ điều kiện công khai của trận). `[VERIFIED]`

## 2. Why

- Giải quyết tình huống thiếu người sát giờ bằng cách phát tín hiệu công khai đến cộng đồng người chơi gần đó. `[INFERRED]`
- Giới hạn bán kính và số người giúp tin SOS rõ ràng, tránh lạm dụng. `[VERIFIED]` (schema)

## 3. Who

| Vai trò | Quyền |
| --- | --- |
| `PLAYER` (chủ đội) | Tạo SOS cho trận của mình, xem danh sách SOS của mình, đóng SOS |
| `PLAYER` khác / Khách | Xem tin SOS công khai (`GET /public/sos`, `GET /players/sos` khi đăng nhập? — danh sách `/players/sos` trả theo quyền người chơi); tham gia trận qua join |
| `VENUE_OWNER` / `ADMIN` | Không dùng route `/players/*` (403) |

`GET /public/sos` công khai; `/players/sos*` yêu cầu `requireAuth` + `requireTrustedOrigin` + role `PLAYER`. `[VERIFIED]`

## 4. When

- Khi trận sắp diễn ra nhưng chưa đủ người, chủ đội đăng SOS; đóng khi đã đủ người hoặc không cần nữa. `[VERIFIED]`

## 5. UX/Usage

- `/nguoi-choi/dang-tim-nguoi-gap-sos`: chọn trận của mình, nhập số người cần (1–10), chọn bán kính 2/5/10 km; gửi tạo SOS; danh sách SOS đã tạo kèm trạng thái, nút đóng. `[VERIFIED]`
- `/tim-nguoi-gap-sos` & `/tim-nguoi-gap-sos-khach`: danh sách tin SOS đang mở kèm thông tin trận, bán kính, số người cần; bấm xem chi tiết trận để tham gia. `[VERIFIED]`
- Trạng thái rỗng khi không có tin SOS. `[VERIFIED]`

## 6. Business Rules

1. `POST /players/sos`: body strict `{ matchRoomId: uuid, neededPlayers: int 1..10, radiusKm: 2 | 5 | 10 }`. `[VERIFIED]`
2. Chỉ chủ đội tạo SOS cho trận của mình; trận phải đủ điều kiện mở (theo kiểm tra service: trận của chủ đội, chưa cutoff/đã hủy/đã ẩn? — tương tự điều kiện phòng mở). `[VERIFIED]` một phần
3. `GET /players/sos`: trả danh sách yêu cầu SOS gắn với các trận của chủ đội/người chơi theo repository (lọc theo chủ sở hữu); có thể lọc/limit theo schema. `[VERIFIED]` (theo route/service)
4. `POST /players/sos/:id/close`: chỉ người tạo/chủ đội được đóng; yêu cầu phải đang `OPEN`; chuyển `CLOSED` (hoặc trạng thái đóng tương ứng); ghi nhận thời gian đóng. `[VERIFIED]`
5. `GET /public/sos`: query strict chỉ `{ sport?: BADMINTON|PICKLEBALL|FOOTBALL, radius?: number }` (theo `public-discovery.schema`); chỉ trả tin `urgent_player_requests.status = OPEN` gắn trận thỏa `teamPublicConditions` và còn chỗ; lọc `radius_km <= radius` nếu có; sắp xếp theo giờ bắt đầu/thời gian tạo/id; tối đa 100. `[VERIFIED]`
6. Trận `locationMode = MANUAL` bị loại khỏi `GET /public/sos` do inner join `court_bookings`. `[VERIFIED]`
7. SOS không tạo participant/payment; người muốn tham gia phải dùng luồng join/hold/pay của trận ([MT-02](./mt-02-match-discovery-join-waitlist.md)). `[VERIFIED]`
8. Không có giới hạn số tin SOS/trận hay thời gian sống tự động ngoài điều kiện trận (trận đầy/cutoff/hết giờ tự ẩn). `[VERIFIED]` (không thấy giới hạn trong schema/service)

## 7. End-to-End Workflow

```mermaid
flowchart LR
  A["Chủ đội mở /nguoi-choi/dang-tim-nguoi-gap-sos"] --> B["POST /players/sos { matchRoomId, neededPlayers, radiusKm }"]
  B --> C["Kiểm tra chủ đội + trận hợp lệ, tạo urgent_player_requests OPEN"]
  C --> D["Khách/người chơi xem /tim-nguoi-gap-sos -> GET /public/sos"]
  D --> E["Chỉ tin OPEN gắn trận công khai + còn chỗ"]
  E --> F["Mở chi tiết trận -> join (MT-02)"]
  G["Chủ đội bấm đóng"] --> H["POST /players/sos/:id/close -> CLOSED"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/player/player.routes.ts](../../../../apps/backend/src/modules/player/player/player.routes.ts) | Route `/sos` GET/POST, `/sos/:id/close` | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.schema.ts](../../../../apps/backend/src/modules/player/player/player.schema.ts) | `playerSosCreateSchema` | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.service.ts](../../../../apps/backend/src/modules/player/player/player.service.ts) | Nghiệp vụ tạo/đóng/liệt kê SOS | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.repository.ts](../../../../apps/backend/src/modules/player/player/player.repository.ts) | Truy vấn/ghi `urgent_player_requests` | `[VERIFIED]` |
| [apps/backend/src/modules/public/public-discovery/public-discovery.routes.ts](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.routes.ts) | `GET /public/sos` | `[VERIFIED]` |
| [apps/backend/src/modules/public/public-discovery/public-discovery.schema.ts](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.schema.ts) | Query sport/radius | `[VERIFIED]` |
| [apps/backend/src/modules/public/public-discovery/public-discovery.repository.ts](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.repository.ts) | SQL SOS công khai | `[VERIFIED]` |
| [apps/frontend/src/pages/player/PostUrgentPlayerRequest.tsx](../../../../apps/frontend/src/pages/player/PostUrgentPlayerRequest.tsx), [FindUrgentPlayers.tsx](../../../../apps/frontend/src/pages/public/FindUrgentPlayers.tsx), [GuestFindUrgentPlayers.tsx](../../../../apps/frontend/src/pages/public/GuestFindUrgentPlayers.tsx) | UI tạo/xem SOS | `[VERIFIED]` |
| [apps/frontend/src/lib/player-api.ts](../../../../apps/frontend/src/lib/player-api.ts), [public-discovery-api.ts](../../../../apps/frontend/src/lib/public-discovery-api.ts) | Client API SOS | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `urgent_player_requests` | `id`, `match_room_id`, `requested_by_user_id`, `needed_players`, `radius_km`, `status`, `created_at`, `closed_at` | Tin SOS |
| `match_rooms` | `status`, `cutoff_at`, `hidden_at`, `max_players`, `host_user_id` | Điều kiện công khai/còn chỗ |
| `match_participants` | `status`, `hold_expires_at` | Đếm activePlayers |
| `court_bookings` → `court_slots` → `courts`/`venues`/`sports` | thời gian, trạng thái, môn | Điều kiện `teamPublicConditions` |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /players/sos` | Auth + trusted origin + PLAYER | `{}` → `{ requests[] }` | Danh sách SOS theo quyền người chơi |
| `POST /players/sos` | Auth + trusted origin + PLAYER | `{ matchRoomId, neededPlayers 1..10, radiusKm 2\|5\|10 }` → `201 { request }` | 400 validation; 403/404/409 theo trận |
| `POST /players/sos/:id/close` | Auth + trusted origin + PLAYER | `{}` → `{ request }` | Chỉ người tạo/chủ đội, đang OPEN |
| `GET /public/sos?sport=&radius=` | Công khai | `{ requests[] }` | Tối đa 100; 400 query sai |

Không tạo notification/audit; không gọi dịch vụ ngoài. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- `neededPlayers` ngoài 1–10, `radiusKm` không thuộc {2,5,10}, `matchRoomId` không phải UUID → 400. `[VERIFIED]`
- Người không phải chủ đội tạo/đóng SOS → 403/404. `[VERIFIED]`
- Trận đã hủy/đã qua cutoff/đã đầy/đã ẩn: tạo SOS bị từ chối hoặc SOS không còn xuất hiện công khai; `[VERIFIED]` cho public filter, `[UNKNOWN]` mã lỗi chính xác khi tạo trên trận không hợp lệ.
- Đóng SOS không tồn tại/không thuộc quyền → 404/403; đóng tin đã đóng → 409 hoặc idempotent tùy service. `[UNKNOWN]` chính xác nhánh lần 2.
- Tin SOS của trận `MANUAL` không xuất hiện công khai (inner join `court_bookings`). `[VERIFIED]`
- Trận đầy chỗ sau khi đăng SOS: tin tự biến mất khỏi danh sách công khai dù trạng thái vẫn `OPEN` trong DB. `[VERIFIED]`
- `radius` query sai kiểu/không phải số dương → 400 theo schema. `[VERIFIED]`
- Không có dữ liệu → `{ requests: [] }`. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [MT-01](./mt-01-match-creation.md)/[MT-02](./mt-02-match-discovery-join-waitlist.md) (trận/chỗ), [VD-03](../venue-discovery/vd-03-public-teams-sos.md) (hiển thị công khai), [VO-02](../venue-owner/vo-02-venue-management.md)/[VO-03](../venue-owner/vo-03-courts-formats-pricing.md) (trạng thái sân), [NP-02](../notifications-platform/np-02-platform-settings-maintenance.md) (môn active).
- Ảnh hưởng [AD-01](../administration/ad-01-admin-overview-players-teams.md) (ẩn trận làm SOS biến mất), [VD-03](../venue-discovery/vd-03-public-teams-sos.md).
- Thay đổi điều kiện công khai trận ảnh hưởng cả SOS.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/public-discovery.test.mjs](../../../../apps/backend/test/public-discovery.test.mjs) | `GET /public/sos`, điều kiện lọc trận/SOS | Có trong bộ 24 test |
| [apps/backend/test/player-operations.test.mjs](../../../../apps/backend/test/player-operations.test.mjs) | Tạo/đóng/liệt kê SOS của người chơi | Có trong bộ 24 test |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | Trận & participant nền | Có trong bộ 24 test |
| Đọc mã schema/service/repository | Xác minh validation & điều kiện công khai | Đã làm |
| E2E UI SOS trên trình duyệt | Chưa chạy | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Không có push notification/geo-matching thực tế theo vị trí người chơi; `radiusKm` chỉ là bộ lọc khai báo của tin, không tính khoảng cách thật. `[VERIFIED]`
- Không có giới hạn số SOS/người/ngày hoặc chống spam. `[VERIFIED]`
- Trận `MANUAL` không hỗ trợ SOS công khai do inner join `court_bookings`. `[VERIFIED]`
- Không tự động đóng SOS khi đủ người (chỉ ẩn khỏi danh sách công khai); trạng thái DB vẫn OPEN đến khi chủ đội đóng. `[VERIFIED]`
- Không lưu lịch sử thay đổi trạng thái SOS/ai đóng. `[VERIFIED]`

## 15. References

- Mã: [player.routes.ts](../../../../apps/backend/src/modules/player/player/player.routes.ts), [player.schema.ts](../../../../apps/backend/src/modules/player/player/player.schema.ts), [player.service.ts](../../../../apps/backend/src/modules/player/player/player.service.ts), [player.repository.ts](../../../../apps/backend/src/modules/player/player/player.repository.ts), [public-discovery module](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.routes.ts).
- UI: [PostUrgentPlayerRequest.tsx](../../../../apps/frontend/src/pages/player/PostUrgentPlayerRequest.tsx), [FindUrgentPlayers.tsx](../../../../apps/frontend/src/pages/public/FindUrgentPlayers.tsx), [GuestFindUrgentPlayers.tsx](../../../../apps/frontend/src/pages/public/GuestFindUrgentPlayers.tsx).
- Liên quan: [VD-03](../venue-discovery/vd-03-public-teams-sos.md), [MT-01](./mt-01-match-creation.md), [MT-02](./mt-02-match-discovery-join-waitlist.md).
- Tài liệu: [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Schema SOS `{ matchRoomId, neededPlayers 1..10, radiusKm 2\|5\|10 }` | `player.schema.ts` | Verified | 2026-12-30 |
| Public SOS chỉ gồm tin OPEN gắn trận công khai còn chỗ, lọc sport/radius, tối đa 100 | `public-discovery.repository.ts`, `public-discovery.schema.ts` | Verified | 2026-12-30 |
| Trận MANUAL không xuất hiện do inner join court_bookings | `public-discovery.repository.ts` | Verified | 2026-12-30 |
| Không có geo-matching thật; radius chỉ là bộ lọc | Schema/mã không tính khoảng cách | Verified | 2026-12-30 |
| Trải nghiệm UI SOS trên trình duyệt thật | Chưa chạy E2E | Not Verified | 2026-12-30 |
