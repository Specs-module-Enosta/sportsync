# ACC-03 — Hồ sơ người chơi, trình độ & không gian cá nhân

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Tài khoản & Truy cập](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `PLAYER` |
| Lối vào UI | `/nguoi-choi/ho-so-ca-nhan`, `/chinh-sua-ho-so`, `/trinh-do-the-thao`, `/tong-quan`, `/doi-cua-toi`, `/chi-tiet-doi-cua-toi`, `/lich-su-ghep-tran`, `/trang-thai-dat-san` |
| API chính | `/users/me/profile`, `/players/overview`, `/players/skills`, `/players/teams`, `/players/history`, `/players/bookings` |
| Dữ liệu | `users`, `player_sport_profiles`, `sports`, `match_participants`, `match_rooms`, `match_reviews`, `match_attendance` |
| Phụ thuộc ngoài | Không |

## 1. What

- Xem/cập nhật hồ sơ công khai của người chơi: `displayName`, `bio`, `readyToPlay`. `[VERIFIED]`
- Xem/cập nhật trình độ tự khai theo từng môn đang hoạt động (thang 1–4) và gợi ý trình độ từ đánh giá đồng đội. `[VERIFIED]`
- Xem tổng quan cá nhân: điểm uy tín + biến động 30 ngày, kỹ năng, 3 đội sắp tới, số lượng đội sắp tới, trận cần đánh giá, khoản thanh toán đang chờ. `[VERIFIED]`
- Xem danh sách đội của tôi (tất cả/sắp tới/lịch sử), chi tiết một đội (thành viên, trạng thái, chat/unread...), lịch sử ghép trận kèm thống kê tham dự, và các lượt đặt sân của tôi. `[VERIFIED]`

## 2. Why

- Người chơi cần hồ sơ & trình độ để đội trưởng/đồng đội đánh giá độ phù hợp; `readyToPlay` báo trạng thái sẵn sàng. `[INFERRED]`
- Tổng quan và lịch sử gom các việc cần làm (thanh toán, đánh giá, đội sắp tới) vào một nơi, giảm bỏ sót. `[INFERRED]`
- Trình độ tự khai kết hợp gợi ý từ đánh giá giúp cân bằng đội và minh bạch kỳ vọng. `[INFERRED]`

## 3. Who

- API hồ sơ `GET/PATCH /users/me/profile` chỉ cho `PLAYER` (vai trò khác 403). `[VERIFIED]`
- Toàn bộ `/players/*` yêu cầu đăng nhập + trusted origin và service kiểm tra `actor.role === "PLAYER"` (mọi endpoint trong module player). `[VERIFIED]`
- `GET /users/:id` cho phép xem `reputation_score` của chính mình (hoặc ADMIN). `[VERIFIED]`

## 4. When

- Khi người chơi vào trang cá nhân, sau đăng nhập, sau khi tạo/join trận, sau khi trận kết thúc (để xem lịch sử/đánh giá), hoặc trước khi tìm đội để cập nhật trình độ. `[INFERRED]` từ UI/route.

## 5. UX/Usage

- `/nguoi-choi/ho-so-ca-nhan` & `/chinh-sua-ho-so`: form hồ sơ; lưu gọi `PATCH /users/me/profile`. `[VERIFIED]`
- `/nguoi-choi/trinh-do-the-thao`: chọn mức 1–4 cho từng môn đang bật; lưu `PUT /players/skills/:code`. `[VERIFIED]`
- `/nguoi-choi/tong-quan`: gọi `GET /players/overview`; hiển thị điểm uy tín, kỹ năng, đội sắp tới, việc cần làm. `[VERIFIED]`
- `/nguoi-choi/doi-cua-toi` (filter scope), `/chi-tiet-doi-cua-toi` (chi tiết kèm chat/QR/waitlist), `/lich-su-ghep-tran` (thống kê + danh sách), `/trang-thai-dat-san` (lượt đặt sân của tôi). `[VERIFIED]`

## 6. Business Rules

1. `PATCH /users/me/profile`: `displayName` bắt buộc 1–80 ký tự sau trim; `bio` tối đa 500 ký tự (có thể rỗng); `readyToPlay` boolean. `[VERIFIED]`
2. Trình độ: `level` nguyên 1–4; `code` phải là môn đang `isActive = true`, nếu không trả lỗi 404/400 theo repository/service (môn không tồn tại/không hoạt động bị từ chối). `[VERIFIED]`
3. `GET /players/teams?scope=all|upcoming|history`:
   - `upcoming`: `startsAt > now`, trạng thái không thuộc `CANCELLED/CLOSED/EXPIRED`, participant status thuộc `HOST/HOLD/PAID/WAITLISTED`.
   - `history`: phần còn lại, sắp xếp giảm dần theo `startsAt`. `[VERIFIED]`
4. `GET /players/overview`: trả `profile { displayName, bio, readyToPlay }`, `reputation { score, updatedAt, delta30d }`, `skills`, `upcomingTeams` (tối đa 3) + `upcomingCount`, `pendingReviewCount` + `pendingReviewMatches`, `actionItems.pendingPayment` (ưu tiên đội HOLD/PENDING còn chỗ). `[VERIFIED]`
5. `GET /players/history`: thống kê `total` (đội đã qua/cancel có participant HOST/PAID/HOLD hoặc có attendance), `attended` (attendance PRESENT), `attendanceRate` phần trăm làm tròn 1 chữ số thập phân, `trustScore`, `pendingReviews`. `[VERIFIED]`
6. `GET /players/bookings` lọc theo `bookingId` tùy chọn (uuid); chỉ trả booking thuộc về người dùng. `[VERIFIED]`
7. `player_sport_profiles` khóa theo `(user_id, sport_id)`; lịch sử đánh giá được tổng hợp để tính gợi ý mức độ (không tự động ghi đè mức tự khai). `[VERIFIED]` (theo repository)
8. Xem chi tiết đội: người dùng phải có quyền xem đội (thành viên hoặc chủ đội/điều kiện tương ứng trong repository); không công khai dữ liệu nhạy cảm qua endpoint auth. `[VERIFIED]` ở mức truy vấn

## 7. End-to-End Workflow

```mermaid
flowchart LR
  A["Cập nhật hồ sơ"] --> B["PATCH /users/me/profile"]
  C["Chọn mức trình độ"] --> D["PUT /players/skills/:code"]
  B --> E["GET /players/overview"]
  D --> E
  E --> F["3 đội sắp tới + việc cần làm"]
  G["GET /players/teams?scope="] --> H["Danh sách đội"]
  H --> I["GET /players/teams/:id"]
  I --> J["Chat / QR / waitlist / hủy"]
  K["GET /players/history"] --> L["Thống kê tham dự + trận cần đánh giá"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/system/users/users.routes.ts](../../../../apps/backend/src/modules/system/users/users.routes.ts) | Route profile `/users/me/profile` | `[VERIFIED]` |
| [apps/backend/src/modules/system/users/users.service.ts](../../../../apps/backend/src/modules/system/users/users.service.ts) | Chỉ PLAYER; cập nhật displayName/bio/readyToPlay | `[VERIFIED]` |
| [apps/backend/src/modules/system/users/users.repository.ts](../../../../apps/backend/src/modules/system/users/users.repository.ts) | `findPlayerProfile`, `updatePlayerProfile` | `[VERIFIED]` |
| [apps/backend/src/modules/system/users/users.schema.ts](../../../../apps/backend/src/modules/system/users/users.schema.ts) | Zod strict schema profile | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.routes.ts](../../../../apps/backend/src/modules/player/player/player.routes.ts) | 15 route người chơi | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.service.ts](../../../../apps/backend/src/modules/player/player/player.service.ts) | Tổng quan, đội, lịch sử, kỹ năng, bookings | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.repository.ts](../../../../apps/backend/src/modules/player/player/player.repository.ts) | Truy vấn đội, kỹ năng, bookings, gợi ý trình độ | `[VERIFIED]` |
| [apps/frontend/src/lib/player-api.ts](../../../../apps/frontend/src/lib/player-api.ts), [player-profile-api.ts](../../../../apps/frontend/src/lib/player-profile-api.ts) | Client gọi API | `[VERIFIED]` |
| [apps/frontend/src/pages/player/PlayerOverview.tsx](../../../../apps/frontend/src/pages/player/PlayerOverview.tsx), [PlayerProfile.tsx](../../../../apps/frontend/src/pages/player/PlayerProfile.tsx), [PlayerEditProfile.tsx](../../../../apps/frontend/src/pages/player/PlayerEditProfile.tsx), [PlayerSportSkillLevels.tsx](../../../../apps/frontend/src/pages/player/PlayerSportSkillLevels.tsx), [PlayerMyTeams.tsx](../../../../apps/frontend/src/pages/player/PlayerMyTeams.tsx), [PlayerMatchHistory.tsx](../../../../apps/frontend/src/pages/player/PlayerMatchHistory.tsx) | UI người chơi | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `users` | `display_name`, `bio`, `ready_to_play`, `reputation_score`, `reputation_updated_at` | Hồ sơ, điểm uy tín |
| `player_sport_profiles` | `user_id`, `sport_id`, `skill_level`, `assessed_at` | Trình độ tự khai theo môn (unique theo cặp) |
| `sports` | `id`, `code`, `name`, `is_active` | Danh mục môn hợp lệ |
| `match_participants` / `match_rooms` / `court_slots` | Trạng thái tham gia, giờ trận, trận đã ẩn | Danh sách đội, lịch sử |
| `match_attendance` | `attendance_status`, `checked_at` | Tỷ lệ tham dự |
| `match_reviews` | `recommended_level`, `rating` | Gợi ý trình độ & trận cần đánh giá |
| `court_bookings` | `booked_by_user_id`, `booking_type`, trạng thái | Lượt đặt sân của tôi |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Mục đích | Ghi chú |
| --- | --- | --- | --- |
| `GET /users/me/profile` | `requireAuth`, PLAYER | Lấy hồ sơ | 403 nếu không phải PLAYER |
| `PATCH /users/me/profile` | Auth + trusted origin, PLAYER | Cập nhật hồ sơ | Validate strict |
| `GET /players/overview` | Auth + trusted origin, PLAYER | Tổng quan | Gọi kèm reviews eligible |
| `GET /players/teams?scope=` | Auth + trusted origin, PLAYER | Danh sách đội | `scope` mặc định `all` |
| `GET /players/teams/:id` | Auth + trusted origin, PLAYER | Chi tiết đội | 400 id sai; 404/403 theo quyền |
| `GET /players/history` | Auth + trusted origin, PLAYER | Lịch sử + thống kê | — |
| `GET /players/skills` | Auth + trusted origin, PLAYER | Kỹ năng + gợi ý | — |
| `PUT /players/skills/:code` | Auth + trusted origin, PLAYER | Cập nhật mức 1–4 | Code `^[A-Z_]{2,30}$` |
| `GET /players/bookings?bookingId=` | Auth + trusted origin, PLAYER | Lượt đặt sân của tôi | Query uuid tùy chọn |

Các endpoint khác trong `/players` (checkin, waitlist, SOS) thuộc [MT-03](../matches-teams/mt-03-captain-management-qr-checkin.md), [MT-02](../matches-teams/mt-02-match-discovery-join-waitlist.md), [MT-06](../matches-teams/mt-06-urgent-sos.md). Không có event/thông báo riêng khi cập nhật hồ sơ/kỹ năng. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- `PATCH /users/me/profile` body thiếu/sai kiểu hoặc có field lạ (strictObject) → 400 `"Validation failed"` (controller theo pattern). `[VERIFIED]`
- `displayName` rỗng sau trim hoặc >80 → 400; `bio` >500 → 400. `[VERIFIED]`
- `PUT /players/skills/:code` level ngoài 1–4/không nguyên → 400; mã môn sai định dạng → 400; môn không active → lỗi từ repository (404/409 tùy thông điệp). `[VERIFIED]`
- `GET /players/teams/:id` id không phải UUID → 400 `"Invalid id"`. `[VERIFIED]`
- Người dùng chưa có đội/booking/lịch sử: trả mảng rỗng, thống kê 0, `attendanceRate = 0`. `[VERIFIED]`
- Trận `MANUAL` không có `court_bookings` có thể bị loại khỏi một số truy vấn danh sách dùng inner join (ví dụ gợi ý kỹ năng từ reviews, một số danh sách). `[VERIFIED]` ở reviews/admin; với player repository cần đối chiếu nếu mở rộng `[NOT VERIFIED]` toàn bộ.
- Người dùng bị khóa: `requireAuth` chặn từ đầu. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [ACC-01](./acc-01-authentication-sessions.md), [MT-02](../matches-teams/mt-02-match-discovery-join-waitlist.md) (participant/team), [TC-01](../trust-community/tc-01-reviews-moderation.md) (pending reviews, gợi ý trình độ), [WP-03](../wallet-payments/wp-03-match-payments-refunds.md) (pendingPayment).
- Thay đổi trạng thái participant/room ảnh hưởng trực tiếp cách phân loại upcoming/history và pending review.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/player-profile.test.mjs](../../../../apps/backend/test/player-profile.test.mjs) | Hồ sơ người chơi, baseline migration | Có trong bộ 24 test |
| [apps/backend/test/player-operations.test.mjs](../../../../apps/backend/test/player-operations.test.mjs) | Tổng quan, đội, lịch sử, kỹ năng, bookings | Có trong bộ 24 test |
| [apps/backend/test/users-profile-baseline-migration.test.mjs](../../../../apps/backend/test/users-profile-baseline-migration.test.mjs) | Migration baseline hồ sơ người dùng | Có trong bộ 24 test |
| Đọc mã service/repository/routes + UI pages | Xác minh công thức thống kê, quyền PLAYER | Đã làm |

## 14. Limitations / Future

- Không có upload ảnh đại diện; hồ sơ chỉ có chữ. `[VERIFIED]`
- Không có API công khai xem hồ sơ người chơi khác (chỉ `GET /users/:id` trả điểm uy tín cho chính chủ/ADMIN). `[VERIFIED]`
- Trình độ là tự khai + gợi ý, không có bài kiểm tra/đánh giá bắt buộc; `readyToPlay` chỉ là cờ boolean. `[VERIFIED]`
- Một số trang trạng thái/hồ sơ có thể dùng dữ liệu fallback khi API lỗi; kiểm thử trình duyệt thật chưa có. `[NOT VERIFIED]`
- Frontend không có test runner; chỉ lint/typecheck/build. `[VERIFIED]`

## 15. References

- Mã: [users module](../../../../apps/backend/src/modules/system/users/users.routes.ts), [player module](../../../../apps/backend/src/modules/player/player/player.routes.ts), [player.repository.ts](../../../../apps/backend/src/modules/player/player/player.repository.ts).
- UI: [apps/frontend/src/pages/player/](../../../../apps/frontend/src/pages/player/routes.ts).
- Liên quan: [MT-02](../matches-teams/mt-02-match-discovery-join-waitlist.md), [MT-03](../matches-teams/mt-03-captain-management-qr-checkin.md), [TC-01](../trust-community/tc-01-reviews-moderation.md).
- Tài liệu: [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Hồ sơ/trình độ/tổng quan chỉ cho PLAYER | `users.service.ts`, `player.service.ts` (`assertPlayer`) | Verified | 2026-12-30 |
| Quy tắc upcoming/history & công thức attendanceRate | `player.service.ts` | Verified | 2026-12-30 |
| `readyToPlay`, bio, displayName lưu trong `users` | `users.schema.ts`, schema `users` | Verified | 2026-12-30 |
| Gợi ý trình độ lấy từ đánh giá đồng đội | `player.repository.ts` | Verified | 2026-12-30 |
| Hành vi UI với API lỗi trên trình duyệt thật | Chưa chạy E2E | Not Verified | 2026-12-30 |
