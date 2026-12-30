# VD-03 — Khám phá đội công khai & tin SOS

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Khám phá sân & Đặt sân trực tiếp](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | Khách, `PLAYER` (viewer đã đăng nhập) |
| Lối vào UI | `/kham-pha-doi`, `/kham-pha-doi-khach`, `/chi-tiet-doi`, `/chi-tiet-doi-khach`, `/tim-nguoi-gap-sos`, `/tim-nguoi-gap-sos-khach` |
| API chính | `GET /public/teams`, `GET /public/teams/:id`, `GET /public/sos` |
| Dữ liệu | `match_rooms`, `match_participants`, `match_payments`, `court_bookings`, `court_slots`, `courts`, `venues`, `sports`, `users`, `urgent_player_requests` |
| Phụ thuộc ngoài | Không |

## 1. What

- `GET /public/teams`: liệt kê tối đa 100 đội/trận đang `OPEN`, chưa qua cutoff/giờ bắt đầu, chưa bị ẩn, còn chỗ, thuộc venue/court/môn ACTIVE, có đủ `depositAmount` và `courtPrice`; hỗ trợ lọc `sport`, tìm kiếm theo tên môn/sân/khu vực/city/tên sân con. Nếu request có phiên hợp lệ, **loại các đội mà viewer đang là thành viên hiệu lực (PAID hoặc HOLD còn hạn)**. `[VERIFIED]`
- `GET /public/teams/:id`: chi tiết đội công khai gồm thông tin trận, `collectedAmount` (tổng cọc PAID), danh sách thành viên hiệu lực (tên hiển thị, trạng thái, isHost) và tối đa 50 khoản đóng góp cọc PAID (tên, số tiền, thời gian). Không lộ email/SĐT/mã đơn. `[VERIFIED]`
- `GET /public/sos`: liệt kê tối đa 100 tin SOS đang `OPEN` gắn với trận đủ điều kiện công khai, còn chỗ; lọc `sport` và `radius` (radiusKm của tin ≤ ngưỡng). `[VERIFIED]`
- Trang `/tim-nguoi-gap-sos`/bản khách hiển thị danh sách tin SOS và lối vào chi tiết đội để tham gia (cần đăng nhập để join). `[VERIFIED]`

## 2. Why

- Tạo mạng lưới mở giúp đội/trận và tin SOS tiếp cận người chơi mới mà không cần chia sẻ link riêng. `[INFERRED]`
- Công khai có kiểm soát: chỉ trận đang mở, còn chỗ, dữ liệu đã ẩn danh một phần (không email/SĐT) để bảo vệ quyền riêng tư. `[VERIFIED]` (cột trả về)

## 3. Who

- Không cần đăng nhập cho cả 3 API; `GET /public/teams` dùng `optionalAuth` để cá nhân hóa việc loại đội đã tham gia. `[VERIFIED]`
- Người dùng đã đăng nhập (PLAYER) dùng danh sách này làm đầu vào cho [MT-02](../matches-teams/mt-02-match-discovery-join-waitlist.md) (join/hold). `[VERIFIED]`
- Chỉ chủ đội/người chơi tạo được trận/SOS (không thuộc miền này). `[VERIFIED]`

## 4. When

- Khi khách/người chơi mở trang khám phá đội hoặc SOS; sau khi tạo trận mới; khi tìm đội phù hợp trình độ/giờ. `[VERIFIED]` từ route/UI.

## 5. UX/Usage

- `/kham-pha-doi` & `/kham-pha-doi-khach`: thanh tìm kiếm, lọc môn, danh sách thẻ đội (sân, giờ, trình độ, số người, cọc, giá sân, chủ đội); khách bấm xem chi tiết → `/chi-tiet-doi-khach` hoặc `/chi-tiet-doi`, cần đăng nhập để tham gia. `[VERIFIED]`
- `/chi-tiet-doi` & `/chi-tiet-doi-khach`: chi tiết, thành viên, khoản đã thu, nút tham gia/đặt chỗ (nếu đăng nhập). `[VERIFIED]`
- `/tim-nguoi-gap-sos` & `/tim-nguoi-gap-sos-khach`: danh sách tin SOS kèm thông tin trận, số người cần, bán kính; bấm xem đội để tham gia. `[VERIFIED]`
- Trạng thái rỗng: “Chưa có đội nào phù hợp” (UI có trạng thái no-data). `[VERIFIED]`

## 6. Business Rules

1. Điều kiện trận công khai (`teamPublicConditions`): `match_rooms.status = 'OPEN'`, `cutoff_at > now`, `court_slots.starts_at > now`, `hidden_at IS NULL`, `deposit_amount IS NOT NULL`, `court_price IS NOT NULL`, `venues.status = 'ACTIVE'`, `courts.status = 'ACTIVE'`, `sports.is_active = true`, `sports.code IN ('BADMINTON','PICKLEBALL','FOOTBALL')`. `[VERIFIED]`
2. `activePlayers` = số participant `PAID` + `HOLD` có `hold_expires_at > now`; danh sách đội chỉ gồm trận `activePlayers < maxPlayers`. `[VERIFIED]`
3. Viewer đã đăng nhập: loại trận nếu viewer có participant `PAID` hoặc `HOLD` còn hạn trong trận đó. `[VERIFIED]`
4. `GET /public/teams` query chỉ cho phép `search` (trim, tối đa 100 ký tự) và `sport` (3 môn); key lạ/lặp key → 400; tìm kiếm không phân biệt hoa/thường theo `position(lower(...) in lower(...))` trên tên môn, tên sân, area, city, tên sân con; sắp xếp theo `starts_at`, `id`; giới hạn 100. `[VERIFIED]`
5. `GET /public/teams/:id`: id phải UUID; query rỗng bắt buộc (có query → 400); trận phải thỏa điều kiện công khai + còn chỗ, nếu không → 404 `"Team not found"`. `[VERIFIED]`
6. Chi tiết đội chỉ trả thành viên hiệu lực (PAID hoặc HOLD còn hạn), mỗi user lấy bản ghi participant mới nhất (`DISTINCT ON user_id ORDER BY joined_at DESC`); chủ đội xếp đầu, sau đó theo thời gian join, tên. `[VERIFIED]`
7. `collectedAmount` và `contributions` chỉ tính `match_payments.kind = 'DEPOSIT'` và `status = 'PAID'`; contributions tối đa 50, sắp theo `paidAt` giảm dần. `[VERIFIED]`
8. `GET /public/sos`: query chỉ `sport` và `radius`; `radius` là số nguyên dương? (theo schema public-discovery; lọc `urgent_player_requests.radius_km <= radius`); điều kiện trận công khai như trên + `urgent_player_requests.status = 'OPEN'` + còn chỗ; sắp theo giờ bắt đầu, thời gian tạo, id; tối đa 100. `[VERIFIED]`
9. Trận tạo theo `locationMode = MANUAL` không có `court_bookings` nên **không xuất hiện** trong các truy vấn công khai này (inner join `court_bookings`). `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
flowchart LR
  A["Khách mở /kham-pha-doi"] --> B["GET /public/teams?search=&sport="]
  B --> C["SQL lọc trận OPEN + còn chỗ + ACTIVE + chưa ẩn"]
  C --> D["Danh sách thẻ đội (tối đa 100)"]
  D --> E["GET /public/teams/:id"]
  E --> F["Chi tiết + thành viên + contributions"]
  F --> G{"Đã đăng nhập?"}
  G -- Có --> H["POST /matches/:id/join (MT-02)"]
  G -- Không --> I["Chuyển đăng nhập/đăng ký (ACC-01)"]
  J["GET /public/sos?sport=&radius="] --> K["Tin SOS OPEN gắn trận công khai"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/public/public-discovery/public-discovery.routes.ts](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.routes.ts) | Route public teams/sos, optionalAuth, validate query | `[VERIFIED]` |
| [apps/backend/src/modules/public/public-discovery/public-discovery.schema.ts](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.schema.ts) | Zod schema query/id | `[VERIFIED]` |
| [apps/backend/src/modules/public/public-discovery/public-discovery.service.ts](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.service.ts) | Gọi repository, 404 team | `[VERIFIED]` |
| [apps/backend/src/modules/public/public-discovery/public-discovery.repository.ts](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.repository.ts) | SQL teams/detail/members/contributions/SOS | `[VERIFIED]` |
| [apps/frontend/src/lib/public-discovery-api.ts](../../../../apps/frontend/src/lib/public-discovery-api.ts) | Client API công khai | `[VERIFIED]` |
| [apps/frontend/src/pages/public/ExploreTeams.tsx](../../../../apps/frontend/src/pages/public/ExploreTeams.tsx), [GuestExploreTeams.tsx](../../../../apps/frontend/src/pages/public/GuestExploreTeams.tsx), [TeamDetails.tsx](../../../../apps/frontend/src/pages/public/TeamDetails.tsx), [GuestTeamDetails.tsx](../../../../apps/frontend/src/pages/public/GuestTeamDetails.tsx), [FindUrgentPlayers.tsx](../../../../apps/frontend/src/pages/public/FindUrgentPlayers.tsx), [GuestFindUrgentPlayers.tsx](../../../../apps/frontend/src/pages/public/GuestFindUrgentPlayers.tsx) | UI khám phá | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `match_rooms` | `id`, `status`, `cutoff_at`, `hidden_at`, `deposit_amount`, `court_price`, `min_players`, `max_players`, `min_level`, `max_level`, `host_user_id` | Nguồn trận công khai |
| `match_participants` | `match_room_id`, `user_id`, `status`, `hold_expires_at`, `joined_at` | Đếm activePlayers, thành viên, loại viewer |
| `match_payments` | `kind='DEPOSIT'`, `status='PAID'`, `amount`, `paid_at` | collectedAmount, contributions |
| `court_bookings` → `court_slots` → `courts`/`venues`/`sports` | giờ, tên sân, khu vực, môn, trạng thái | Thông tin hiển thị & điều kiện công khai |
| `urgent_player_requests` | `status='OPEN'`, `needed_players`, `radius_km`, `created_at` | Tin SOS |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /public/teams?search=&sport=` | Công khai + optionalAuth | `{ teams[] }` | 400 query sai; tối đa 100 |
| `GET /public/teams/:id` | Công khai | `{ team: { ..., collectedAmount, members[], contributions[] } }` | 400 id/query sai; 404 |
| `GET /public/sos?sport=&radius=` | Công khai | `{ requests[] }` | 400 query sai; tối đa 100 |
| `GET /public/sports` | Công khai | Danh sách cấu hình môn | Dùng cho bộ lọc/nhãn |

Không tạo event hay notification. Không gọi dịch vụ ngoài. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Không có dữ liệu: trả mảng rỗng `{ teams: [] }` / `{ requests: [] }`. `[VERIFIED]`
- `search` rỗng sau trim coi như không lọc; `search` >100 hoặc key lạ → 400. `[VERIFIED]`
- Team đã đầy chỗ, quá cutoff, đã bắt đầu, bị ẩn hoặc venue/court bị đình chỉ: biến mất khỏi danh sách; `GET /public/teams/:id` trả 404. `[VERIFIED]`
- Viewer đã ở trong đội (PAID/HOLD hợp lệ): không thấy đội trong danh sách; nếu mở chi tiết trực tiếp vẫn xem được công khai (không chặn theo viewer). `[VERIFIED]`
- HOLD hết hạn: không được đếm vào activePlayers/thành viên/contributions; nhưng bản ghi vẫn trong DB đến khi cron dọn (`OI-01`). `[VERIFIED]`
- Team `locationMode = MANUAL` không xuất hiện (inner join `court_bookings`). `[VERIFIED]`
- `optionalAuth` gặp cookie hỏng/thiếu secret/DB lỗi: bỏ qua và coi như khách, không lỗi. `[VERIFIED]`
- `sport` ngoài enum hoặc `radius` sai kiểu → 400. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [MT-01](../matches-teams/mt-01-match-creation.md) (trận OPEN), [MT-02](../matches-teams/mt-02-match-discovery-join-waitlist.md) (join/hold), [MT-06](../matches-teams/mt-06-urgent-sos.md) (tạo/đóng SOS), [VO-02](../venue-owner/vo-02-venue-management.md)/[VO-03](../venue-owner/vo-03-courts-formats-pricing.md)/[VO-05](../venue-owner/vo-05-manual-slots-locks.md) (trạng thái sân/slot), [AD-01](../administration/ad-01-admin-overview-players-teams.md) (ẩn đội).
- Thay đổi trạng thái participant/payment/room ảnh hưởng ngay danh sách công khai.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/public-discovery.test.mjs](../../../../apps/backend/test/public-discovery.test.mjs) | Danh sách/chi tiết đội, SOS, lọc, ẩn viewer, dữ liệu nhạy cảm | Có trong bộ 24 test |
| [apps/backend/test/public-sports.test.mjs](../../../../apps/backend/test/public-sports.test.mjs) | Cấu hình môn công khai | Có trong bộ 24 test |
| Đọc mã repository/routes | Xác minh SQL, cột trả về, giới hạn 100/50 | Đã làm |
| E2E UI khám phá trên trình duyệt | Chưa chạy trong đợt này | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Luôn inner join `court_bookings` → trận địa điểm `MANUAL` không bao giờ công khai; nếu muốn hỗ trợ cần đổi join + điều kiện `courtPrice/deposit` (đề xuất, chưa làm). `[VERIFIED]`
- Không phân trang; cắt cứng 100 đội/SOS, contributions cắt 50. `[VERIFIED]`
- Tìm kiếm dùng `position(lower(...))`, không có index full-text; hiệu năng có thể giảm khi dữ liệu lớn. `[INFERRED]`
- Không lọc theo trình độ/khoảng cách địa lý thực (chỉ `radius_km` khai báo của SOS). `[VERIFIED]`
- Không trả ảnh bìa sân trong danh sách đội; không có trạng thái realtime. `[VERIFIED]`

## 15. References

- Mã: [public-discovery module](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.repository.ts), [public-discovery-api.ts](../../../../apps/frontend/src/lib/public-discovery-api.ts), [public-discovery.routes.ts](../../../../apps/backend/src/modules/public/public-discovery/public-discovery.routes.ts).
- Liên quan: [VD-01](./vd-01-public-venue-map-slots.md), [MT-01](../matches-teams/mt-01-match-creation.md), [MT-02](../matches-teams/mt-02-match-discovery-join-waitlist.md), [MT-06](../matches-teams/mt-06-urgent-sos.md), [AD-01](../administration/ad-01-admin-overview-players-teams.md).
- Tài liệu: [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Điều kiện công khai trận & activePlayers (PAID/HOLD còn hạn) | `public-discovery.repository.ts` | Verified | 2026-12-30 |
| Viewer đăng nhập không thấy đội mình đã tham gia | `publicTeamsStatement` + `optionalAuth` | Verified | 2026-12-30 |
| Chi tiết đội không lộ email/SĐT/mã đơn | Cột select trong repository | Verified | 2026-12-30 |
| Trận MANUAL bị loại do inner join court_bookings | `teamJoins` | Verified | 2026-12-30 |
| Hiển thị UI với dữ liệu thật trên trình duyệt | Chưa chạy E2E | Not Verified | 2026-12-30 |
