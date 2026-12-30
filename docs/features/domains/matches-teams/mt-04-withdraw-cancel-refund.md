# MT-04 — Rút lui, hủy trận & hoàn tiền

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Trận đấu, đội & cộng tác](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | Người chơi (rút lui), Chủ đội (hủy trận), `ADMIN` (hủy qua API hủy) |
| Lối vào UI | `/nguoi-choi/danh-sach-cho-rut-lui`, `/nguoi-choi/trang-thai-hoan-tien`, `/nguoi-choi/chi-tiet-doi-cua-toi` |
| API chính | `POST /matches/:id/withdraw`, `POST /matches/:id/cancel`, `GET /matches/:id/refunds` |
| Dữ liệu | `match_rooms`, `match_participants`, `match_payments`, `match_refunds`, `court_bookings`, `wallets`, `wallet_transactions`, `notifications`, `match_audit_log` |
| Phụ thuộc ngoài | Không trực tiếp (hoàn tiền vào ví nội bộ) |

## 1. What

- Thành viên đang giữ chỗ/đã trả (`HOLD`/`PAID`) có thể **rút lui** trước cutoff; hệ thống chuyển participant sang `WITHDRAWN`, hoàn tiền cọc đã trả vào ví và hủy payment đang chờ. `[VERIFIED]`
- Chủ đội có thể **hủy trận** trước cutoff (hoặc `ADMIN` hủy bất kể cutoff); hệ thống hủy các payment đang chờ, hủy lượt đặt sân liên quan, hoàn tiền cho người đã `PAID` vào ví, ghi audit và thông báo cho thành viên/chủ sân. `[VERIFIED]`
- Chủ đội, thành viên hoặc `ADMIN` xem danh sách hoàn tiền của trận (`GET /matches/:id/refunds`); thành viên chỉ thấy refund của mình. `[VERIFIED]`
- Chủ sân cũng có thể hủy lượt đặt `MATCH` của mình tại [VO-06](../venue-owner/vo-06-owner-bookings.md) — dùng chung cơ chế `cancelLocked`. `[VERIFIED]`

## 2. Why

- Cho phép người chơi thay đổi kế hoạch trong giới hạn thời gian và bảo đảm tiền đã trả được hoàn lại vào ví minh bạch. `[VERIFIED]`
- Bảo vệ chủ đội/chủ sân khỏi rút/hủy sát giờ bằng mốc cutoff. `[VERIFIED]`

## 3. Who

| Hành động | Người được phép | Điều kiện |
| --- | --- | --- |
| Rút lui | Thành viên có participant `HOLD`/`PAID` (không phải chủ đội) | Trận `DRAFT`/`OPEN`, trước `cutoff_at` và trước mốc `withdrawalCutoffHours` (nếu cấu hình) |
| Hủy trận | Chủ đội (`host_user_id`) hoặc `ADMIN` | Chủ đội: trước `cutoff_at`; ADMIN: không giới hạn cutoff |
| Xem refunds | Chủ đội, thành viên từng tham gia, ADMIN | Thành viên chỉ thấy refund của mình |

Route yêu cầu đăng nhập + `requireTrustedOrigin`; service kiểm tra quyền. `[VERIFIED]`

## 4. When

- Khi thành viên không thể tham gia trận và muốn rút trước giờ chốt. `[VERIFIED]`
- Khi chủ đội hủy kèo (ví dụ không đủ người, sân bị trục trặc); hệ thống cũng tự hủy khi hết hạn cọc/cutoff không đủ điều kiện (`HOST_DEPOSIT_EXPIRED`, `NOT_ENOUGH_PAID_PLAYERS`, `VENUE_NOT_APPROVED`, ...). `[VERIFIED]`

## 5. UX/Usage

- `/nguoi-choi/chi-tiet-doi-cua-toi`: nút rút lui cho thành viên (trước hạn) hoặc hủy trận cho chủ đội; hiển thị lý do cutoff nếu bị chặn. `[VERIFIED]`
- `/nguoi-choi/danh-sach-cho-rut-lui`: đội trưởng xem danh sách chờ/người rút lui và trạng thái hoàn tiền liên quan. `[VERIFIED]`
- `/nguoi-choi/trang-thai-hoan-tien`: xem trạng thái hoàn tiền của trận (`GET /matches/:id/refunds`). `[VERIFIED]`
- Trang trạng thái `/trang-thai/da-huy-tran`, `/trang-thai/yeu-cau-rut-lui` (theo registry) minh họa kết quả. `[VERIFIED]`

## 6. Business Rules

1. `withdrawRoom` (trong transaction khóa trận): chủ đội **không được** withdrawn (lỗi `"Withdrawal is closed"`); trận phải ở `DRAFT`/`OPEN` và `cutoff_at > now`; nếu cấu hình `withdrawalCutoffHours > 0` (từ `platform_settings`) thì không được rút khi `now > startsAt − withdrawalCutoffHours` (lỗi `"Withdrawal cutoff has passed"`). `[VERIFIED]`
2. Người rút phải có participant `HOLD` hoặc `PAID` mới nhất; chuyển sang `WITHDRAWN`, ghi `left_at`; nếu có payment: payment `PAID` được tạo refund `WITHDRAWAL` và cộng tiền vào ví; payment `PENDING` chuyển `CANCELLED`; ghi `match_audit_log` `WITHDRAWN`. `[VERIFIED]`
3. `cancelRoom`: nếu actor không phải `ADMIN`, phải là chủ đội và `cutoff_at > now`, nếu không → 403 `"Cannot cancel this match"`. `ADMIN` được hủy bất kể cutoff. `[VERIFIED]`
4. `cancelLocked` (dùng chung cho hủy trận, chủ sân từ chối/hủy booking, hết hạn/cutoff): chuyển trận `CANCELLED`; hủy các `match_payments` đang `PENDING`; hủy `court_bookings` liên quan (giải phóng slot); với mỗi payment `PAID` tạo `match_refunds` (trạng thái `COMPLETED` khi cộng ví thành công) và cộng tiền vào ví người dùng; ghi audit; gửi thông báo cho người tham gia và chủ sân. `[VERIFIED]`
5. `GET /matches/:id/refunds`: chủ đội và `ADMIN` thấy toàn bộ refund của trận; thành viên khác chỉ thấy refund của chính mình; người không tham gia → 403. `[VERIFIED]`
6. Hoàn tiền chỉ ghi có vào ví nội bộ (`wallets.balance` + `wallet_transactions`), **không** chuyển khoản ngân hàng/PayOS. `[VERIFIED]`
7. Payment đến muộn sau khi trận đã hủy/hết hạn hoặc người đã rút: `applyPaidPayment` tự động hoàn tiền thay vì giữ chỗ (`match_refunds`). `[VERIFIED]`
8. Chủ sân hủy booking của trận: áp dụng cùng cơ chế hoàn tiền cho người chơi đã PAID; xem [VO-06](../venue-owner/vo-06-owner-bookings.md). `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Người chơi yêu cầu rút lui"] --> B{"Là chủ đội?"}
  B -- Có --> X1["409/403 Withdrawal is closed"]
  B -- Không --> C{"Trận DRAFT/OPEN & trước cutoff & trước withdrawalCutoffHours?"}
  C -- Không --> X2["409 Conflict"]
  C -- Có --> D["participant -> WITHDRAWN"]
  D --> E{"Có payment?"}
  E -- PAID --> F["Tạo refund + cộng ví"]
  E -- PENDING --> G["Payment -> CANCELLED"]
  H["Chủ đội hủy trận"] --> I{"Trước cutoff_at? (hoặc ADMIN)"}
  I -- Không --> X3["403 Cannot cancel this match"]
  I -- Có --> J["cancelLocked: trận CANCELLED"]
  J --> K["Hủy payment PENDING + court_booking + giải phóng slot"]
  J --> L["Hoàn tiền PAYED -> ví + refund record + audit + notification"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/matches/matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts) | Route withdraw, cancel, refunds | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.schema.ts](../../../../apps/backend/src/modules/player/matches/matches.schema.ts) | `reasonSchema` cho hủy trận | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts) | Lấy cấu hình `withdrawalCutoffHours`, gọi withdraw/cancel/refunds | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts) | `withdrawRoom`, `cancelRoom`, `cancelLocked`, `refundPayment`, `listRefunds` | `[VERIFIED]` |
| [apps/backend/src/modules/system/settings/settings.service.ts](../../../../apps/backend/src/modules/system/settings/settings.service.ts) | Nguồn `withdrawalCutoffHours`, `bookingCancelCutoffHours` | `[VERIFIED]` |
| [apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx), [TeamCaptainRefundStatus.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainRefundStatus.tsx), [PlayerMyTeamDetails.tsx](../../../../apps/frontend/src/pages/player/PlayerMyTeamDetails.tsx) | UI rút lui/hủy/hoàn tiền | `[VERIFIED]` |
| [apps/frontend/src/lib/matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts) | Client withdraw/cancel/refunds | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `match_rooms` | `id`, `status`, `host_user_id`, `cutoff_at`, `court_booking_id` | Trạng thái trận bị hủy |
| `match_participants` | `status` (`WITHDRAWN`, `CANCELLED`, `PAID`, `HOLD`), `left_at` | Trạng thái rút/hủy |
| `match_payments` | `status` (`PENDING`→`CANCELLED`, `PAID`), `amount`, `user_id` | Nguồn hoàn tiền |
| `match_refunds` | `match_room_id`, `match_payment_id`, `user_id`, `amount`, `status`, `reason`, `reconciliation_status` | Bản ghi hoàn tiền |
| `wallets` / `wallet_transactions` | `balance`, `transaction_type`, `amount`, tham chiếu | Cộng tiền hoàn vào ví |
| `court_bookings` / `court_slots` | `status`, `court_slot_id` | Hủy booking, giải phóng slot |
| `match_audit_log` | `match_room_id`, `action`, `actor_user_id`, `metadata` | Vết kiểm toán trận |
| `notifications` | `type`, `match_room_id`, `target_url` | Thông báo người chơi/chủ sân |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `POST /matches/:id/withdraw` | Auth + trusted origin + PLAYER | `{}` → `{ participant, refunds[] }` | 409 `Withdrawal is closed` / `Withdrawal cutoff has passed` / `No active participation` |
| `POST /matches/:id/cancel` | Auth + trusted origin (chủ đội hoặc ADMIN) | `{ reason }` (3–255) → `{ status: CANCELLED }` | 403 `Cannot cancel this match`; 400 reason |
| `GET /matches/:id/refunds` | Auth | `{}` → `{ refunds[] }` | Lọc theo quyền xem (chủ đội/ADMIN vs thành viên) |
| Nội bộ: `refundPayment` | Gọi trong transaction | Tạo `match_refunds`, cộng ví, ghi `wallet_transactions` | Idempotent theo trạng thái payment/refund |

Không gọi PayOS/ngân hàng để hoàn tiền; không tạo refund tiền mặt cho trận (chỉ chủ sân ghi nhận hoàn thủ công ở VO-06 khi đã thu tiền mặt). `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Chủ đội gọi withdraw → 409 `"Withdrawal is closed"`. `[VERIFIED]`
- Rút sau `cutoff_at` hoặc sau mốc `withdrawalCutoffHours` trước giờ bắt đầu → 409. `[VERIFIED]`
- Người không có participant `HOLD`/`PAID` → 409 `"No active participation"`. `[VERIFIED]`
- Chủ đội hủy sau cutoff → 403; ADMIN hủy được dù sau cutoff. `[VERIFIED]`
- Hủy trận nhiều lần: lần sau participant/payment không còn PENDING/PAID phù hợp; `cancelLocked` chạy lại có thể trả CANCELLED (idempotent một phần) hoặc lỗi tùy trạng thái — `[UNKNOWN]` hành vi lần 2 chính xác (chưa thấy guard trạng thái trong `cancelRoom`). `[NOT VERIFIED]`
- Payment đến sau hủy/rút: tự tạo refund (không giữ chỗ); tiền vào ví, không mất. `[VERIFIED]`
- Hủy trận có booking sân đối tác: booking chuyển CANCELLED, slot giải phóng; chủ sân nhận thông báo. `[VERIFIED]`
- Ví người dùng bị khóa/không tồn tại (dữ liệu bất thường): refund có thể thất bại/rơi vào đối soát? — `refundPayment` dùng ví; lỗi ví không rõ, `[UNKNOWN]` runtime. `[NOT VERIFIED]`
- Payment PENDING bị hủy nhưng người dùng vẫn hoàn tất link PayOS cũ: webhook nhận diện payment đã hủy → xử lý như late/cancelled (hoàn tiền hoặc đối soát), theo `recordPayment`. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [MT-01](./mt-01-match-creation.md)/[MT-02](./mt-02-match-discovery-join-waitlist.md), [WP-01](../wallet-payments/wp-01-wallet-ledger.md)/[WP-03](../wallet-payments/wp-03-match-payments-refunds.md), [NP-02](../notifications-platform/np-02-platform-settings-maintenance.md) (`withdrawalCutoffHours`), [VO-06](../venue-owner/vo-06-owner-bookings.md) (hủy booking của chủ sân), [NP-01](../notifications-platform/np-01-notification-center-fcm.md).
- Ảnh hưởng [AD-02](../administration/ad-02-transactions-refund-reconciliation.md) (refund cần đối soát), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md) (booking MATCH bị hủy không tính doanh thu), [TC-02](../trust-community/tc-02-reputation-appeals.md) (uy tín nếu bị hủy/không tham dự), [VO-06](../venue-owner/vo-06-owner-bookings.md).
- Thay đổi chính sách hoàn tiền/cutoff ảnh hưởng trực tiếp số dư ví và đối soát.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | Rút lui, hủy trận, cutoff, hoàn tiền | Có trong bộ 24 test |
| [apps/backend/test/owner-booking-lifecycle.test.mjs](../../../../apps/backend/test/owner-booking-lifecycle.test.mjs) | Chủ sân hủy booking & hoàn tiền | Có trong bộ 24 test |
| [apps/backend/test/features-completion.test.mjs](../../../../apps/backend/test/features-completion.test.mjs) | Luồng bổ sung | Có trong bộ 24 test |
| [apps/backend/test/player-operations.test.mjs](../../../../apps/backend/test/player-operations.test.mjs) | Thao tác người chơi/đội | Có trong bộ 24 test |
| Đọc mã repository/service | Xác minh điều kiện cutoff, refund, ví | Đã làm |
| E2E UI rút/hủy/hoàn tiền | Chưa chạy trình duyệt | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Hoàn tiền chỉ vào ví nội bộ, không hoàn về nguồn PayOS/ngân hàng; người dùng không rút tiền ra ngoài được. `[VERIFIED]`
- Không có chính sách hoàn tiền theo bậc (ví dụ hoàn một phần nếu rút sát giờ); hiện là hoàn toàn bộ khoản đã trả nếu còn trong hạn, chặn nếu quá hạn. `[VERIFIED]`
- Hủy trận không có lưu lý do vào bảng riêng ngoài `match_audit_log` metadata; không có tranh chấp/kháng nghị cho phí sân. `[VERIFIED]`
- `cancelRoom` không kiểm tra trạng thái trận trước khi gọi `cancelLocked` (có thể gọi lại trên trận đã hủy); cần xác minh/guard. `[INFERRED]`
- Không tự động thông báo cho người trong waitlist khi trận hủy (theo mã hiện tại chỉ thông báo participant/chủ sân). `[INFERRED]`

## 15. References

- Mã: [matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts), [matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts), [matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts), [matches.schema.ts](../../../../apps/backend/src/modules/player/matches/matches.schema.ts), [settings.service.ts](../../../../apps/backend/src/modules/system/settings/settings.service.ts).
- UI: [PlayerMyTeamDetails.tsx](../../../../apps/frontend/src/pages/player/PlayerMyTeamDetails.tsx), [TeamCaptainWaitlistWithdrawals.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainWaitlistWithdrawals.tsx), [TeamCaptainRefundStatus.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainRefundStatus.tsx), [matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts).
- Liên quan: [MT-01](./mt-01-match-creation.md), [MT-02](./mt-02-match-discovery-join-waitlist.md), [WP-03](../wallet-payments/wp-03-match-payments-refunds.md), [VO-06](../venue-owner/vo-06-owner-bookings.md), [AD-02](../administration/ad-02-transactions-refund-reconciliation.md).
- Tài liệu: [match-payment.md](../../../../apps/backend/docs/match-payment.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Điều kiện rút lui: không phải chủ đội, trận DRAFT/OPEN, trước cutoff và withdrawalCutoffHours | `matches.repository.ts` (`withdrawRoom`), `matches.service.ts` | Verified | 2026-12-30 |
| Hủy trận: chủ đội trước cutoff hoặc ADMIN; `cancelLocked` hoàn tiền & giải phóng slot | `matches.repository.ts` (`cancelRoom`, `cancelLocked`) | Verified | 2026-12-30 |
| Hoàn tiền chỉ vào ví nội bộ | `refundPayment` + schema ví | Verified | 2026-12-30 |
| `GET /matches/:id/refunds` lọc quyền xem | `matches.repository.ts` (`listRefunds`) | Verified | 2026-12-30 |
| Hành vi gọi hủy lần hai & lỗi ví khi hoàn tiền | Chưa chạy test tình huống này | Unknown | 2026-12-30 |
| E2E UI | Chưa chạy trình duyệt | Not Verified | 2026-12-30 |
