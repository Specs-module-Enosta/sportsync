# MT-02 — Khám phá trận, tham gia giữ chỗ & danh sách chờ

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Trận đấu, đội & cộng tác](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `PLAYER` |
| Lối vào UI | `/kham-pha-doi`, `/chi-tiet-doi`, `/nguoi-choi/danh-sach-cho-rut-lui`, `/nguoi-choi/chi-tiet-doi-cua-toi` |
| API chính | `GET /matches`, `GET /matches/:id`, `POST /matches/:id/join`, `POST/DELETE /players/teams/:id/waitlist`, `POST /players/teams/:id/waitlist/:participantId/remove` |
| Dữ liệu | `match_rooms`, `match_participants`, `match_payments`, `court_bookings`, `court_slots`, `sports`, `notifications` |
| Phụ thuộc ngoài | PayOS nếu trả cọc online (qua WP-03) |

## 1. What

- Liệt kê trận đang mở (`GET /matches`) theo môn/ngày, loại trận `DRAFT`/ẩn/đã đầy/đã qua cutoff/đã bắt đầu/viewer đã tham gia. `[VERIFIED]`
- Người chơi vào một trận còn chỗ để giữ chỗ (`HOLD`) và thanh toán cọc để chuyển `PAID`; nếu trận đã đủ người thì có thể vào **danh sách chờ** (`WAITLISTED`), rời danh sách chờ hoặc đội trưởng xóa người khỏi danh sách chờ. `[VERIFIED]`
- HOLD hết hạn tự động chuyển `EXPIRED` và giải phóng chỗ; hệ thống có thể tự mời người trong danh sách chờ khi có chỗ trống (theo cơ chế `processRoom`/waitlist trong repository — xem ghi chú). `[VERIFIED]` một phần

## 2. Why

- Cho phép tìm kèo nhanh và giữ chỗ công bằng có thời hạn; danh sách chờ tận dụng chỗ trống khi có người rút/hết hạn. `[INFERRED]`
- Cọc trước giúp chủ đội đảm bảo đủ quân và đủ tiền sân. `[VERIFIED]`

## 3. Who

- `PLAYER` đã đăng nhập; mọi thao tác join/waitlist yêu cầu role `PLAYER` (service kiểm tra). `[VERIFIED]`
- Khách xem danh sách công khai qua [VD-03](../venue-discovery/vd-03-public-teams-sos.md) (không cần đăng nhập); `GET /matches` yêu cầu đăng nhập. `[VERIFIED]`
- Đội trưởng/chủ đội có quyền xóa người khỏi danh sách chờ qua route `waitlist/:participantId/remove`. `[VERIFIED]`

## 4. When

- Khi người chơi tìm đội để tham gia, bấm giữ chỗ/thanh toán cọc, hoặc tham gia danh sách chờ khi trận đã đủ người. `[VERIFIED]`
- Khi có người rút/hết hạn HOLD/hủy trận, chỗ trống có thể được lấp bởi người trong danh sách chờ (cơ chế mời thay thế; xem thêm trạng thái frontend `ReplacementInvitation`). `[VERIFIED]` (trạng thái UI) / `[UNKNOWN]` (chính xác cách mời qua API nào)

## 5. UX/Usage

- `/kham-pha-doi` (và bản khách): danh sách trận mở, lọc môn; bấm vào chi tiết. `[VERIFIED]`
- `/chi-tiet-doi`: thông tin trận, thành viên, khoản đã thu, nút tham gia/giữ chỗ/thanh toán; nếu đầy → tham gia danh sách chờ; nếu đã trong trận → quản lý đội. `[VERIFIED]`
- `/nguoi-choi/danh-sach-cho-rut-lui`: đội trưởng xem danh sách chờ & người rút lui, xóa khỏi danh sách chờ. `[VERIFIED]`
- Trạng thái UI `/trang-thai/vao-danh-sach-cho`, `/trang-thai/moi-thay-the`... (theo registry) minh họa trạng thái chờ/mời thay thế. `[VERIFIED]`

## 6. Business Rules

1. `GET /matches`: query strict `{ sport?: BADMINTON|PICKLEBALL|FOOTBALL, date?: YYYY-MM-DD hợp lệ }`. Chỉ trả trận `status = OPEN`, chưa bị ẩn, chưa qua cutoff/giờ bắt đầu, còn chỗ (activePlayers < maxPlayers), không có viewer là thành viên hiệu lực; sắp xếp theo giờ bắt đầu; tối đa 100 (theo `openRooms`). `[VERIFIED]`
2. Active player = participant `PAID` hoặc `HOLD` còn hạn (`hold_expires_at` null hoặc > now). HOLD hết hạn không được đếm. `[VERIFIED]`
3. `GET /matches/:id`: yêu cầu UUID hợp lệ; trả chi tiết trận kèm participants/payments theo quyền xem (chủ đội/thành viên; trận OPEN công khai trong nội bộ người chơi đăng nhập; trận DRAFT chỉ chủ đội). `[VERIFIED]` (theo service/repository)
4. `POST /matches/:id/join`: chỉ khi trận `OPEN`, chưa qua cutoff, còn chỗ, người chơi chưa có participant hiệu lực trong trận; tạo participant `HOLD` với `hold_expires_at` = now + `sports.hold_minutes`; tạo payment `DEPOSIT` `PENDING` cho người chơi; trả thông tin thanh toán/link. `[VERIFIED]`
5. Thời hạn giữ chỗ: nếu không thanh toán trước `hold_expires_at`, participant chuyển `EXPIRED` và chỗ được giải phóng (cron mỗi phút / `processRoom` / `closeDue`). `[VERIFIED]`
6. Người chơi đã `HOLD`/`PAID` không thể join lại; người có participant `CANCELLED/EXPIRED/REMOVED` có thể join lại nếu còn chỗ (tạo/kích hoạt lại participant theo repository). `[VERIFIED]` một phần
7. `POST /players/teams/:id/waitlist`: chỉ áp dụng khi trận đã đầy chỗ (hoặc theo điều kiện repository); tạo participant `WAITLISTED` (không giữ chỗ, không tạo payment); không cho join waitlist trùng/đã là thành viên hiệu lực. `[VERIFIED]` (theo service/summary)
8. `DELETE /players/teams/:id/waitlist`: người chơi tự rời danh sách chờ của mình. `[VERIFIED]`
9. `POST /players/teams/:id/waitlist/:participantId/remove`: đội trưởng/chủ đội xóa một người khỏi danh sách chờ (participant phải thuộc trận và đang `WAITLISTED`). `[VERIFIED]`
10. Không cho self-join/thanh toán thay người khác; mọi payment gắn đúng `user_id` người chơi; xem [WP-03](../wallet-payments/wp-03-match-payments-refunds.md) cho quy tắc thanh toán/hoàn. `[VERIFIED]`
11. Khi đủ `minPlayers` PAID và đủ tiền sân → trận `CONFIRMED`; nếu đủ người nhưng thiếu tiền → `PENDING_SETTLEMENT` (chờ quyết toán); nếu đến cutoff chưa đủ `minPlayers` → hủy & hoàn tiền người đã PAID. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Người chơi mở /kham-pha-doi"] --> B["GET /matches?sport=&date="]
  B --> C["Chọn trận OPEN còn chỗ"]
  C --> D["POST /matches/:id/join"]
  D --> E{"Còn chỗ & chưa có participant hiệu lực?"}
  E -- Không --> X["409/400 (đầy, đã tham gia, quá cutoff)"]
  E -- Có --> F["Tạo participant HOLD + payment DEPOSIT PENDING (hold_expires_at)"]
  F --> G{"Thanh toán trong hạn?"}
  G -- Có --> H["applyPaidPayment: HOLD -> PAID"]
  G -- Không --> I["Hết hạn: EXPIRED, giải phóng chỗ"]
  C --> J["Trận đã đầy -> tham gia waitlist"]
  J --> K["POST /players/teams/:id/waitlist"]
  K --> L["WAITLISTED"]
  L --> M{"Có chỗ trống?"}
  M -- Có --> N["Mời thay thế / xử lý theo processRoom"]
  M -- Không --> O["Chờ hoặc rời waitlist"]
  H --> P{"Đủ minPlayers & đủ tiền?"}
  P -- Đủ --> Q["CONFIRMED"]
  P -- Thiếu tiền --> R["PENDING_SETTLEMENT"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/matches/matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts) | Route list/get/join | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.routes.ts](../../../../apps/backend/src/modules/player/player/player.routes.ts) | Route waitlist join/leave/remove | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.service.ts](../../../../apps/backend/src/modules/player/player/player.service.ts) | Nghiệp vụ waitlist | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.repository.ts](../../../../apps/backend/src/modules/player/player/player.repository.ts) | Ghi/xóa participant WAITLISTED | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts) | Join, payment link/ví, process cutoff | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts) | `openRooms`, `joinRoom`, `applyPaidPayment`, `processRoom`, `closeDue` | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.policy.ts](../../../../apps/backend/src/modules/player/matches/matches.policy.ts) | `cutoffDecision` | `[VERIFIED]` |
| [apps/frontend/src/pages/public/ExploreTeams.tsx](../../../../apps/frontend/src/pages/public/ExploreTeams.tsx), [TeamDetails.tsx](../../../../apps/frontend/src/pages/public/TeamDetails.tsx), [apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx) | UI khám phá/chi tiết/danh sách chờ | `[VERIFIED]` |
| [apps/frontend/src/lib/matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts) | Client matches/join/waitlist | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `match_rooms` | `status`, `cutoff_at`, `starts_at`, `max_players`, `min_players`, `hidden_at`, `sport_id` | Trận đang mở & điều kiện cutoff |
| `match_participants` | `match_room_id`, `user_id`, `status`, `hold_expires_at`, `joined_at` | HOLD/PAID/WAITLISTED/EXPIRED/... |
| `match_payments` | `kind`, `amount`, `status`, `order_code`, `payment_link_id`, `hold_expires_at` | Khoản cọc/quyết toán |
| `sports` | `default_deposit_amount`, `hold_minutes`, `cutoff_minutes`, `settlement_timeout_minutes` | Tham số thời hạn/cọc |
| `notifications` | `match_room_id`, `type`, `target_url` | Thông báo cho người chơi/chủ đội |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /matches` | Auth | `?sport=&date=` → `{ matches[] }` | 400 query sai; tối đa 100 |
| `GET /matches/:id` | Auth | `{ match }` | 400 id; 404/403 |
| `POST /matches/:id/join` | Auth + trusted origin + PLAYER | `{}` → thông tin participant HOLD + payment/link (theo service) | 400/404/409 |
| `POST /matches/:id/payment-link` | Auth + trusted origin | `{ kind? }` → link PayOS | Tạo/refresh link |
| `POST /matches/:id/payments/wallet` | Auth + trusted origin | `{ kind }` → thanh toán ví | Xem WP-03 |
| `POST /players/teams/:id/waitlist` | Auth + trusted origin + PLAYER | `{}` → `{ participant }` | 409 nếu còn chỗ/đã waitlist/đã trong đội |
| `DELETE /players/teams/:id/waitlist` | Auth + trusted origin + PLAYER | `{}` → `{ message }` | Rời danh sách chờ |
| `POST /players/teams/:id/waitlist/:participantId/remove` | Auth + trusted origin (chủ đội) | `{}` → `{ message }` | Xóa người khỏi danh sách chờ |

Event/notification: tạo khi join/HOLD/thanh toán/hết hạn/hủy; FCM dispatch qua cron/dispatch. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Trận không tồn tại/không phải UUID → 404/400. `[VERIFIED]`
- Trận `DRAFT`, đã hủy, đã ẩn, đã qua cutoff/giờ bắt đầu → join bị từ chối (409/400); biến mất khỏi `GET /matches`. `[VERIFIED]`
- Trận đầy chỗ → join bị từ chối (dùng waitlist); người đã `WAITLISTED` join lại → 409; người đã `HOLD`/`PAID` → 409. `[VERIFIED]`
- HOLD hết hạn đúng lúc thanh toán: nếu payment đến sau khi hết hạn/bị hủy → auto-refund theo `applyPaidPayment` (tiền vào ví/refund), không giữ chỗ. `[VERIFIED]`
- Join đồng thời 2 người cho chỗ cuối: transaction khóa trận/participant đảm bảo không vượt `maxPlayers`; một người nhận lỗi/được chuyển waitlist tùy service. `[VERIFIED]` (cơ chế transaction)
- `date` không hợp lệ hoặc key lạ → 400. `[VERIFIED]`
- Người dùng bị khóa → `requireAuth` chặn. `[VERIFIED]`
- Trận `MANUAL` không xuất hiện trong danh sách public (VD-03) nhưng vẫn có thể truy cập nội bộ nếu biết id và đủ quyền; `GET /matches` có join `court_bookings` nên cũng loại trận MANUAL? — hành vi `openRooms` dùng join court_bookings, cần lưu ý. `[VERIFIED]` theo repository

## 12. Dependencies / Impact

- Phụ thuộc [MT-01](./mt-01-match-creation.md) (trận OPEN, payment), [WP-03](../wallet-payments/wp-03-match-payments-refunds.md) (thanh toán/hoàn), [MT-04](./mt-04-withdraw-cancel-refund.md) (rút/hủy), [VO-06](../venue-owner/vo-06-owner-bookings.md) (duyệt booking), [TC-02](../trust-community/tc-02-reputation-appeals.md) (uy tín ảnh hưởng hiển thị), [NP-01](../notifications-platform/np-01-notification-center-fcm.md).
- Ảnh hưởng [MT-03](./mt-03-captain-management-qr-checkin.md) (thành viên để điểm danh), [MT-05](./mt-05-team-chat.md) (quyền chat theo HOLD/PAID), [TC-01](../trust-community/tc-01-reviews-moderation.md) (điều kiện đánh giá), [AD-01](../administration/ad-01-admin-overview-players-teams.md).
- Thay đổi `hold_minutes`/cutoff ở [NP-02](../notifications-platform/np-02-platform-settings-maintenance.md) ảnh hưởng toàn bộ luồng join/giữ chỗ.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | List/get/join, cutoff, thanh toán, quyết toán | Có trong bộ 24 test |
| [apps/backend/test/player-operations.test.mjs](../../../../apps/backend/test/player-operations.test.mjs) | Waitlist, overview/teams của người chơi | Có trong bộ 24 test |
| [apps/backend/test/public-discovery.test.mjs](../../../../apps/backend/test/public-discovery.test.mjs) | Danh sách công khai & ẩn viewer | Có trong bộ 24 test |
| [apps/backend/test/slot-lock.test.mjs](../../../../apps/backend/test/slot-lock.test.mjs) | Tranh chấp slot/chỗ | Có trong bộ 24 test |
| Đọc mã service/repository | Xác minh activePlayers, HOLD expiry, waitlist | Đã làm |
| E2E UI join/waitlist + PayOS | Chưa chạy trình duyệt/PayOS thật | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Danh sách giới hạn 100, không phân trang; lọc chỉ theo môn/ngày, chưa lọc trình độ/khu vực/khoảng cách. `[VERIFIED]`
- Cơ chế mời thay thế từ waitlist chưa có tài liệu/API rõ ràng ngoài trạng thái UI; cần xác minh chi tiết luồng mời (có thể chỉ là trạng thái minh họa/UI). `[UNKNOWN]` một phần
- Trận `MANUAL` bị loại khỏi `openRooms` do inner join `court_bookings` — hạn chế đã biết. `[VERIFIED]`
- Không có thông báo push tức thời nếu thiếu FCM; phụ thuộc cron/dispatch. `[VERIFIED]`
- Không có giới hạn tần suất join/rời waitlist (spam). `[VERIFIED]` (không thấy rate limit)

## 15. References

- Mã: [matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts), [matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts), [matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts), [player.routes.ts](../../../../apps/backend/src/modules/player/player/player.routes.ts), [player.service.ts](../../../../apps/backend/src/modules/player/player/player.service.ts), [player.repository.ts](../../../../apps/backend/src/modules/player/player/player.repository.ts).
- UI: [ExploreTeams.tsx](../../../../apps/frontend/src/pages/public/ExploreTeams.tsx), [TeamDetails.tsx](../../../../apps/frontend/src/pages/public/TeamDetails.tsx), [TeamCaptainWaitlistWithdrawals.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx), [matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts).
- Liên quan: [MT-01](./mt-01-match-creation.md), [MT-04](./mt-04-withdraw-cancel-refund.md), [WP-03](../wallet-payments/wp-03-match-payments-refunds.md), [VD-03](../venue-discovery/vd-03-public-teams-sos.md).
- Tài liệu: [match-payment.md](../../../../apps/backend/docs/match-payment.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md), [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| ActivePlayers = PAID + HOLD còn hạn; danh sách loại trận đầy/ẩn/quá cutoff | `public-discovery.repository.ts`, `matches.repository.ts` | Verified | 2026-12-30 |
| Join tạo HOLD có hạn + payment PENDING; hết hạn EXPIRED | `matches.repository.ts`, `matches.service.ts` | Verified | 2026-12-30 |
| Waitlist join/leave/remove hoạt động và giới hạn quyền chủ đội | `player.service.ts`, `player.repository.ts`, `player.routes.ts` | Verified | 2026-12-30 |
| Cơ chế mời thay thế từ waitlist | Chỉ thấy trạng thái UI/không thấy API mời riêng | Unknown | 2026-12-30 |
| Hành vi UI join/waitlist trên trình duyệt thật | Chưa chạy E2E | Not Verified | 2026-12-30 |
