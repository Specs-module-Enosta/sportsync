# MT-01 — Tạo trận/đội 4 bước & cọc mở trận

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Trận đấu, đội & cộng tác](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `PLAYER` (đội trưởng/chủ đội) |
| Lối vào UI | `/tao-doi-1-thong-tin-doi` → `/tao-doi-2-chon-san-va-thoi-gian` → `/tao-doi-3-quy-tien-dong-gop` → `/tao-doi-4-xac-nhan`; `/thanh-toan` |
| API chính | `POST /matches`, `GET /matches/:id`, `POST /matches/:id/payments/wallet`, `POST /matches/:id/payment-link` |
| Dữ liệu | `match_rooms`, `match_participants`, `match_payments`, `court_bookings`, `court_slots`, `sports`, `notifications` |
| Phụ thuộc ngoài | PayOS (nếu chủ đội chọn thanh toán online) |

## 1. What

- Người chơi tạo đội/trận mới qua luồng 4 bước: thông tin đội → chọn sân & thời gian (sân đối tác hoặc địa điểm tự nhập) → quỹ/cọc → xác nhận. `[VERIFIED]`
- Với sân đối tác, trận gắn một hoặc nhiều khung giờ liền kề của cùng sân (tối đa 6) và tạo lượt đặt sân `MATCH` chờ chủ sân duyệt; với địa điểm tự nhập (`MANUAL`), trận không có `court_booking`. `[VERIFIED]`
- Chủ đội trả khoản cọc ban đầu (qua ví hoặc PayOS); khi thanh toán thành công, trận chuyển từ `DRAFT` (chỉ chủ đội thấy) sang `OPEN` để người khác tham gia. `[VERIFIED]`
- Hệ thống tự động xử lý khi hết hạn cọc/chưa đủ người/đến cutoff: xác nhận trận, yêu cầu quyết toán hoặc hủy & hoàn tiền. `[VERIFIED]`

## 2. Why

- Chuẩn hóa luồng chia tiền sân: chủ đội đặt cọc giữ chỗ, người tham gia đóng góp phần cọc, quyết toán phần còn lại trước khi chốt trận. `[VERIFIED]`
- Hỗ trợ cả sân trên nền tảng và sân ngoài (MANUAL) để đội không bị giới hạn đối tác. `[VERIFIED]`

## 3. Who

- `PLAYER` đã đăng nhập (guard `CreateTeamGuard` cho các bước tạo đội; backend kiểm tra role người chơi cho hành động tạo/thanh toán). `[VERIFIED]`
- Xem trận: thành viên/chủ đội (trận `DRAFT` chỉ chủ đội); khám phá công khai qua [VD-03](../venue-discovery/vd-03-public-teams-sos.md)/[MT-02](./mt-02-match-discovery-join-waitlist.md). `[VERIFIED]`
- Chủ sân duyệt lượt đặt `MATCH` tại [VO-06](../venue-owner/vo-06-owner-bookings.md). `[VERIFIED]`

## 4. When

- Khi người chơi muốn lập kèo/giao lưu và mời người khác tham gia; khi cần đặt sân đối tác gắn với trận. `[VERIFIED]`
- Tạo trận `MANUAL` khi chơi ở sân ngoài hệ thống. `[VERIFIED]`

## 5. UX/Usage

- Bước 1 `/tao-doi-1-thong-tin-doi`: tên đội, mô tả, loại kèo (`FIND_PLAYERS`/`FRIENDLY`), trình độ (`BEGINNER`/`INTERMEDIATE`/`ADVANCED`/`ANY`), số người tối thiểu/tối đa. `[VERIFIED]`
- Bước 2 `/tao-doi-2-chon-san-va-thoi-gian`: chọn sân đối tác + một/nhiều slot liền kề hoặc nhập địa điểm ngoài + giờ + giá sân. `[VERIFIED]`
- Bước 3 `/tao-doi-3-quy-tien-dong-gop`: xem cọc mặc định theo môn, phần chủ đội trả, tổng quỹ dự kiến. `[VERIFIED]`
- Bước 4 `/tao-doi-4-xac-nhan`: xác nhận và gửi `POST /matches`; sau đó chuyển sang `/thanh-toan` để trả cọc chủ đội qua ví/PayOS; trận hiển thị `DRAFT` cho đến khi thanh toán xong. `[VERIFIED]`
- Các trang trạng thái `/trang-thai/tao-doi-thanh-cong`, `/trang-thai/cho-xac-nhan-thanh-toan`... là UI minh họa/trạng thái. `[VERIFIED]`

## 6. Business Rules

1. `POST /matches` nhận một trong hai biến thể strict:
   - **Sân đối tác**: `courtSlotId?` hoặc `courtSlotIds?` (mảng 1–6 UUID), bắt buộc có một trong hai; `teamName?` 2–120 trim, `description?` ≤500, `playType?`, `level?`, `minPlayers`/`maxPlayers` nguyên 1–100 và `minPlayers <= maxPlayers`. `[VERIFIED]`
   - **Địa điểm tự nhập**: `locationType = "MANUAL"`, `sportCode ∈ {FOOTBALL,PICKLEBALL,BADMINTON}`, `locationName` 2–120, `locationAddress` 2–300, `startsAt`/`endsAt` ISO có offset và `endsAt > startsAt`, `courtPrice` nguyên dương ≤ 2.147.483.647, cùng các trường đội/số người. `[VERIFIED]`
2. Với sân đối tác: các slot phải thuộc **cùng một sân**, còn trống, chưa khóa, chưa qua cutoff/giờ bắt đầu, môn active; nhiều slot phải liên tiếp; tối đa 6 slot. Việc kiểm tra và tạo booking thực hiện trong transaction khóa slot. `[VERIFIED]`
3. Giá sân `courtPrice` = tổng giá các slot (sân đối tác) hoặc `courtPrice` nhập (MANUAL); cọc mặc định lấy `sports.default_deposit_amount` của môn. `[VERIFIED]`
4. Khoản chủ đội phải trả ban đầu: `captainAmount = courtPrice - (maxPlayers - 1) * deposit` (chủ đội trả cọc của mình + phần bù để đủ giá sân khi tối đa người). `[VERIFIED]` (công thức trong `matches.repository.ts`)
5. Trận được tạo ở trạng thái `DRAFT` (chỉ chủ đội xem); với sân đối tác tạo `court_bookings` loại `MATCH`, trạng thái `PENDING_APPROVAL` (chờ chủ sân duyệt), `paymentStatus = UNCOLLECTED`. `[VERIFIED]`
6. Chủ đội thanh toán cọc qua `POST /matches/:id/payments/wallet` (ví) hoặc `POST /matches/:id/payment-link` (PayOS). Khi payment `DEPOSIT` của chủ đội thành công: participant `HOST` chuyển `PAID`, trận chuyển `OPEN` (và hiển thị công khai nếu đủ điều kiện). `[VERIFIED]`
7. Thời hạn giữ chỗ thanh toán lấy `holdMinutes` của môn (hoặc `paymentTimeoutMinutes` cho PayOS link); hết hạn chưa trả → trận bị hủy (`HOST_DEPOSIT_EXPIRED`), booking/slot được giải phóng. `[VERIFIED]`
8. Vòng đời trận: `DRAFT` → `OPEN` → (`PENDING_SETTLEMENT` nếu đã đủ `minPlayers` nhưng chưa đủ tiền sân; `CONFIRMED` nếu tiền đã đủ) hoặc `CANCELLED`/`EXPIRED`. `processRoom` chỉ xử lý khi có booking được duyệt (với trận đối tác), không phải `MANUAL`? — trận MANUAL không có booking nên quy tắc duyệt venue không áp dụng; `cutoffDecision` kiểm tra `bookingStatus === "APPROVED"`. `[VERIFIED]`
9. `GET /matches` chỉ trả trận `OPEN` (công khai nội bộ người chơi) theo lọc `sport`/`date`, loại trận ẩn/đủ người/đã qua cutoff/đã bắt đầu/viewer đã tham gia — chi tiết ở [MT-02](./mt-02-match-discovery-join-waitlist.md). `[VERIFIED]`
10. Trận `DRAFT` không lộ cho người khác; `GET /matches/:id` yêu cầu quyền chủ đội/thành viên hoặc trận công khai. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
sequenceDiagram
  participant H as Chủ đội
  participant FE as 4 bước tạo đội
  participant API as /matches
  participant DB as PostgreSQL
  participant PAY as PayOS/Wallet
  H->>FE: Nhập thông tin đội, chọn sân/slot hoặc MANUAL
  FE->>API: POST /matches
  API->>DB: Transaction: kiểm tra slot, tạo match_rooms DRAFT + participants HOST + court_bookings PENDING_APPROVAL (nếu partner)
  API-->>FE: { match DRAFT, captainAmount }
  H->>FE: Chọn trả ví hoặc PayOS
  FE->>API: POST /matches/:id/payments/wallet (hoặc /payment-link)
  API->>PAY: Ghi nợ ví / tạo link
  PAY-->>API: Paid (webhook hoặc ví)
  API->>DB: applyPaidPayment: HOST PAID, DRAFT -> OPEN, tạo payment DEPOSIT
  API-->>FE: Trận OPEN, công khai để người khác join
  Note over API,DB: processRoom định kỳ khi đến cutoff / hết hạn cọc
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/matches/matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts) | Route list/create/get/pay/withdraw/cancel/refunds + booking/owner/webhook/slot | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.schema.ts](../../../../apps/backend/src/modules/player/matches/matches.schema.ts) | `createMatchSchema` (partner/manual), `walletPaymentSchema`, `decisionSchema`, ... | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.policy.ts](../../../../apps/backend/src/modules/player/matches/matches.policy.ts) | `cutoffDecision` (booking APPROVED, đủ minPlayers, đủ tiền) | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts) | Nghiệp vụ tạo trận, thanh toán, quyết toán, rút/hủy, webhook | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts) | Transaction tạo trận/booking, `applyPaidPayment`, `processRoom`, `cancelLocked` | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/payos.ts](../../../../apps/backend/src/modules/player/matches/payos.ts) | Tạo link/kiểm tra giao dịch PayOS cho trận | `[VERIFIED]` |
| [apps/frontend/src/pages/public/CreateTeamStep1TeamDetails.tsx](../../../../apps/frontend/src/pages/public/CreateTeamStep1TeamDetails.tsx), [CreateTeamStep2VenueAndTime.tsx](../../../../apps/frontend/src/pages/public/CreateTeamStep2VenueAndTime.tsx), [CreateTeamStep3SharedFund.tsx](../../../../apps/frontend/src/pages/public/CreateTeamStep3SharedFund.tsx), [CreateTeamStep4Confirmation.tsx](../../../../apps/frontend/src/pages/public/CreateTeamStep4Confirmation.tsx), [CreateTeamGuard.tsx](../../../../apps/frontend/src/pages/public/CreateTeamGuard.tsx), [Payment.tsx](../../../../apps/frontend/src/pages/public/Payment.tsx) | UI tạo đội 4 bước + thanh toán | `[VERIFIED]` |
| [apps/frontend/src/lib/create-team-draft.ts](../../../../apps/frontend/src/lib/create-team-draft.ts), [matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts) | Lưu nháp luồng & client API | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `match_rooms` | `id`, `host_user_id`, `sport_id`, `court_booking_id`, `location_mode`, `location_name/address`, `starts_at`, `ends_at`, `court_price`, `deposit_amount`, `min_players`, `max_players`, `play_type`, `level`, `status`, `cutoff_at`, `hidden_at` | Trận/đội |
| `match_participants` | `match_room_id`, `user_id`, `status` (`HOST/HOLD/PAID/WAITLISTED/CANCELLED/EXPIRED/REMOVED`), `hold_expires_at` | Thành viên & giữ chỗ |
| `match_payments` | `match_room_id`, `user_id`, `kind` (`DEPOSIT`/`SETTLEMENT`), `amount`, `status` (`PENDING/PAID/...`), `payment_link_id`, `order_code`, `paid_at` | Khoản thu của trận |
| `match_refunds` | `match_room_id`, `user_id`, `amount`, `status`, `reconciliation_status` | Hoàn tiền khi hủy/rút |
| `court_bookings` | `court_slot_id`, `match_room_id`, `booking_type='MATCH'`, `status`, `payment_status` | Lượt đặt sân gắn trận (trừ MANUAL) |
| `court_slots` | `starts_at`, `ends_at`, `price`, `court_id` | Slot giữ chỗ |
| `sports` | `default_deposit_amount`, `hold_minutes`, `cutoff_minutes`, `settlement_timeout_minutes` | Tham số môn |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `POST /matches` | Auth + trusted origin (PLAYER) | `createMatchSchema` → `201 { match }` | 400 validation; 409 slot không khả dụng/trùng |
| `GET /matches` | Auth | `?sport=&date=` → `{ matches[] }` | Danh sách trận đang mở |
| `GET /matches/:id` | Auth | `{ match }` | 400 id; 404/403 theo quyền |
| `POST /matches/:id/payments/wallet` | Auth + trusted origin (PLAYER) | `{ kind: DEPOSIT\|SETTLEMENT }` → kết quả thanh toán | Idempotent một phần theo trạng thái payment |
| `POST /matches/:id/payment-link` | Auth + trusted origin (PLAYER) | `{ kind? }` → link PayOS | Cần cấu hình PayOS |
| `POST /matches/:id/settlement` | Auth + trusted origin | Tạo yêu cầu quyết toán cho thành viên | Xem [WP-03](../wallet-payments/wp-03-match-payments-refunds.md) |
| `POST /payments/payos/webhook` | Chữ ký PayOS (miễn bảo trì) | Webhook → xử lý payment | Idempotent `eventKey`; xem WP-02/WP-03 |
| `GET /court-slots` | Auth | Danh sách slot khả dụng cho tạo trận | Có cutoff/lọc theo môn |
| Event `MATCH_*`/notifications | Tạo khi tạo/thanh toán/hủy | Thông báo cho chủ đội/thành viên/chủ sân | Push FCM qua cron/dispatch |

## 11. Exceptions / Edge Cases

- Body không khớp một trong hai biến thể (thiếu slot lẫn MANUAL, `minPlayers > maxPlayers`, MANUAL thiếu trường/endsAt ≤ startsAt) → 400. `[VERIFIED]`
- Slot không tồn tại/đã khóa/đã đặt/hết hạn cutoff/khác sân hoặc không liên tiếp → lỗi 409/400 từ service. `[VERIFIED]`
- Môn không active/không thuộc 3 môn → 400/404. `[VERIFIED]`
- Chủ đội không thanh toán trước khi hết hạn hold → trận `CANCELLED`, booking `CANCELLED`, thông báo. `[VERIFIED]`
- Chủ đội chọn PayOS nhưng không hoàn tất: payment link hết hạn; có thể tạo lại link; nếu hết hold → hủy. `[VERIFIED]`
- `captainAmount` âm hoặc bằng 0 khi cọc mặc định lớn hơn giá sân (ví dụ sân rẻ, maxPlayers cao): công thức không kẹp; hành vi tạo payment với số tiền ≤0 `[UNKNOWN]` (chưa kiểm chứng; cần validate). `[NOT VERIFIED]`
- Chủ sân từ chối booking `MATCH` → `processRoom`/hủy trận theo quy tắc, hoàn tiền chủ đội nếu đã trả. `[VERIFIED]`
- Hai người tạo trận cùng slot đồng thời → transaction khóa slot, một người thất bại. `[VERIFIED]`
- Trận `MANUAL` không xuất hiện ở các danh sách dùng inner join `court_bookings` (public/admin) — hạn chế đã biết. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [VO-03](../venue-owner/vo-03-courts-formats-pricing.md)/[VO-05](../venue-owner/vo-05-manual-slots-locks.md) (slot), [VO-06](../venue-owner/vo-06-owner-bookings.md) (duyệt booking MATCH), [WP-02](../wallet-payments/wp-02-payos-topup.md)/[WP-03](../wallet-payments/wp-03-match-payments-refunds.md) (PayOS/ví/hoàn tiền), [NP-01](../notifications-platform/np-01-notification-center-fcm.md).
- Đầu vào cho [MT-02](./mt-02-match-discovery-join-waitlist.md), [MT-03](./mt-03-captain-management-qr-checkin.md), [MT-04](./mt-04-withdraw-cancel-refund.md), [MT-05](./mt-05-team-chat.md), [TC-01](../trust-community/tc-01-reviews-moderation.md), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md), [AD-01](../administration/ad-01-admin-overview-players-teams.md).
- Thay đổi công thức cọc/quyết toán ảnh hưởng toàn bộ luồng tài chính trận.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | Tạo trận, join, cutoff, thanh toán, quyết toán | Có trong bộ 24 test |
| [apps/backend/test/guest-booking.test.mjs](../../../../apps/backend/test/guest-booking.test.mjs) | Đặt hộ khách (service) | Có trong bộ 24 test |
| [apps/backend/test/slot-lock.test.mjs](../../../../apps/backend/test/slot-lock.test.mjs) | Khóa slot khi tạo trận/đặt sân | Có trong bộ 24 test |
| [apps/backend/test/features-completion.test.mjs](../../../../apps/backend/test/features-completion.test.mjs) | Luồng bổ sung | Có trong bộ 24 test |
| Đọc mã schema/service/repository | Xác minh công thức & trạng thái | Đã làm |
| E2E UI 4 bước + PayOS live | Chưa chạy trình duyệt/PayOS thật | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Trận `MANUAL` bị loại khỏi public/admin list do inner join `court_bookings`; không hiển thị trên [VD-03](../venue-discovery/vd-03-public-teams-sos.md), không có trong thống kê admin hiện tại. `[VERIFIED]`
- Không kiểm tra `captainAmount > 0`; cần xử lý trường hợp cọc mặc định vượt giá sân. `[INFERRED]`
- Không có huỷ tạo trận trước khi trả cọc ngoài việc chờ hết hạn hold (chủ đội chưa có API rút trận DRAFT? — xem `withdraw` chỉ dành cho trận OPEN/đã cọc; `[UNKNOWN]` hành vi hủy DRAFT). `[NOT VERIFIED]`
- UI bước tạo đội lưu nháp phía client (`create-team-draft.ts`); không đồng bộ đa thiết bị. `[VERIFIED]`
- Việc tạo trận đối tác phụ thuộc chủ sân duyệt booking; nếu chủ sân không duyệt, trận không thể chốt theo cutoff (`VENUE_NOT_APPROVED`). `[VERIFIED]`

## 15. References

- Mã: [matches module](../../../../apps/backend/src/modules/player/matches/matches.routes.ts), [matches.schema.ts](../../../../apps/backend/src/modules/player/matches/matches.schema.ts), [matches.policy.ts](../../../../apps/backend/src/modules/player/matches/matches.policy.ts), [matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts), [matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts), [payos.ts](../../../../apps/backend/src/modules/player/matches/payos.ts).
- UI: [CreateTeamStep1TeamDetails.tsx](../../../../apps/frontend/src/pages/public/CreateTeamStep1TeamDetails.tsx), [CreateTeamStep2VenueAndTime.tsx](../../../../apps/frontend/src/pages/public/CreateTeamStep2VenueAndTime.tsx), [CreateTeamStep3SharedFund.tsx](../../../../apps/frontend/src/pages/public/CreateTeamStep3SharedFund.tsx), [CreateTeamStep4Confirmation.tsx](../../../../apps/frontend/src/pages/public/CreateTeamStep4Confirmation.tsx), [Payment.tsx](../../../../apps/frontend/src/pages/public/Payment.tsx), [create-team-draft.ts](../../../../apps/frontend/src/lib/create-team-draft.ts), [matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts).
- Liên quan: [MT-02](./mt-02-match-discovery-join-waitlist.md), [MT-03](./mt-03-captain-management-qr-checkin.md), [MT-04](./mt-04-withdraw-cancel-refund.md), [MT-05](./mt-05-team-chat.md), [WP-03](../wallet-payments/wp-03-match-payments-refunds.md), [VO-06](../venue-owner/vo-06-owner-bookings.md).
- Tài liệu: [match-payment.md](../../../../apps/backend/docs/match-payment.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Hai biến thể tạo trận (partner slot tối đa 6 / MANUAL) & validate | `matches.schema.ts` | Verified | 2026-12-30 |
| Trận DRAFT → thanh toán chủ đội → OPEN | `matches.service.ts`, `matches.repository.ts` | Verified | 2026-12-30 |
| Công thức `captainAmount = courtPrice - (maxPlayers-1)*deposit` | `matches.repository.ts` | Verified | 2026-12-30 |
| `cutoffDecision`: booking APPROVED, đủ minPlayers, đủ tiền → CONFIRMED/PENDING_SETTLEMENT | `matches.policy.ts` | Verified | 2026-12-30 |
| Trận MANUAL bị loại khỏi danh sách inner join court_bookings | `admin.repository.ts`, `public-discovery.repository.ts` | Verified | 2026-12-30 |
| Luồng với PayOS live trên trình duyệt | Chưa chạy E2E | Not Verified | 2026-12-30 |
