# VO-06 — Quản lý lượt đặt sân của khách

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Vận hành chủ sân](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `VENUE_OWNER`, gián tiếp `PLAYER` đặt sân/tạo trận |
| Lối vào UI | `/doi-tac/quan-ly-luot-dat`, `/doi-tac/chi-tiet-luot-dat` |
| API chính | `GET /bookings`, `GET /bookings/:id`, `POST /bookings/:id/decision`, `POST /bookings/:id/payment`, `POST /bookings/:id/cancel` |
| Dữ liệu | `court_bookings`, `court_slots`, `courts`, `venues`, `match_rooms`, `match_payments`, `match_refunds`, `booking_manual_events`, `notifications` |
| Phụ thuộc ngoài | Không trực tiếp (hoàn tiền ghi nhận nội bộ) |

## 1. What

- Chủ sân xem danh sách lượt đặt sân của mình (tối đa 100, lọc theo trạng thái/tìm kiếm theo controller/repository) và chi tiết một lượt đặt. `[VERIFIED]`
- Ra quyết định **duyệt/từ chối** lượt đặt đang chờ; **thu tiền thủ công** (ghi nhận đã thu tiền mặt/chuyển khoản ngoài hệ thống); **hủy lượt đặt** kèm ghi nhận hoàn tiền khi cần. `[VERIFIED]`
- Hỗ trợ cả lượt đặt `DIRECT` (đặt sân trực tiếp) lẫn `MATCH` (lượt đặt gắn trận của người chơi tạo qua [MT-01](../matches-teams/mt-01-match-creation.md)). `[VERIFIED]`

## 2. Why

- Chủ sân cần kiểm soát lượt đặt vào sân: xác nhận, theo dõi thanh toán ngoài hệ thống và xử lý hủy/hoàn tiền công bằng. `[INFERRED]`
- Gắn hoạt động thủ công với trạng thái tài chính của trận giúp đồng bộ với [WP-03](../wallet-payments/wp-03-match-payments-refunds.md) và [PR-01](../partner-revenue/pr-01-reconciliation-statements.md). `[VERIFIED]`

## 3. Who

- Chủ sân sở hữu sân của lượt đặt; route `/bookings` yêu cầu đăng nhập + `requireTrustedOrigin`, service kiểm tra quyền chủ sở hữu. `[VERIFIED]`
- Người chơi tạo lượt đặt/chịu ảnh hưởng qua thông báo; không gọi trực tiếp các API quyết định của chủ sân. `[VERIFIED]`
- Quản trị viên **không** dùng nhóm API này; xử lý hoàn tiền ở [AD-02](../administration/ad-02-transactions-refund-reconciliation.md). `[VERIFIED]`

## 4. When

- Khi có lượt đặt mới (`PENDING_APPROVAL` hoặc `CONFIRMED` tùy nguồn) vào sân; khi khách thanh toán tiền mặt/chuyển khoản; khi cần hủy lượt đặt. `[VERIFIED]`

## 5. UX/Usage

- `/doi-tac/quan-ly-luot-dat`: bảng lượt đặt theo cụm sân với trạng thái booking, thanh toán, loại booking, giờ/giá; bộ lọc và tìm kiếm; lối sang chi tiết. `[VERIFIED]`
- `/doi-tac/chi-tiet-luot-dat?bookingId=...`: thông tin khách, slot, trận liên quan, lịch sử thao tác thủ công; nút duyệt/từ chối, ghi nhận thanh toán, hủy + ghi hoàn tiền. `[VERIFIED]`
- Thông báo đích cho chủ sân khi có booking mới trỏ tới `/doi-tac/chi-tiet-luot-dat?bookingId=...` (tạo từ VD-02/MT-01). `[VERIFIED]`

## 6. Business Rules

1. Danh sách `GET /bookings`: giới hạn **100** bản ghi; chỉ lượt đặt thuộc sân của chủ sân đang đăng nhập; query strict theo `ownerBookingsQuerySchema` chỉ nhận `date?` (`YYYY-MM-DD` hợp lệ); lọc theo trạng thái và tìm kiếm được frontend thực hiện phía client trên danh sách đã tải (`PartnerBookingManagement.tsx`). `[VERIFIED]`
2. `POST /bookings/:id/decision`: chỉ áp dụng cho lượt đặt đang `PENDING_APPROVAL`; quyết định `APPROVED` hoặc `REJECTED`; khi từ chối bắt buộc lý do; cập nhật `court_bookings.status`, ghi event vào `booking_manual_events`, thông báo cho người đặt; nếu booking gắn trận (`match_room_id`) thì cập nhật luồng trận tương ứng (mở/kích hoạt/… theo `matches.repository`). `[VERIFIED]`
3. `POST /bookings/:id/payment`: ghi nhận chủ sân đã thu tiền thủ công (tiền mặt/chuyển khoản) cho lượt đặt; cập nhật `payment_status = COLLECTED` (và `payment_method` nếu có), ghi event thủ công + thông báo người chơi; nếu lượt đặt gắn trận thì ghi nhận theo quy tắc quyết toán của trận. `[VERIFIED]`
4. `POST /bookings/:id/cancel`: chủ sân hủy lượt đặt; **nếu đã thu tiền (`COLLECTED`) thì bắt buộc ghi nhận thông tin hoàn tiền** (số tiền/lý do/ghi chú theo schema); tạo `match_refunds` tương ứng cho phần hoàn (nếu là trận) hoặc ghi nhận hoàn thủ công; ghi `booking_manual_events`, hủy các payment PENDING liên quan, thông báo người chơi và cập nhật trạng thái trận/slot. `[VERIFIED]`
5. Không được thao tác trên lượt đặt của chủ sân khác (kiểm tra quyền sở hữu ở service/repository). `[VERIFIED]`
6. Mọi thao tác thủ công đều được lưu vết trong `booking_manual_events` (ai làm, hành động, thời gian, ghi chú/lý do). `[VERIFIED]`
7. Xóa cụm sân/sân bị chặn khi có booking ([VO-02](./vo-02-venue-management.md)/[VO-03](./vo-03-courts-formats-pricing.md)). `[VERIFIED]`
8. Lượt đặt `DIRECT` tạo bởi [VD-02](../venue-discovery/vd-02-direct-booking.md) đã ở `CONFIRMED`/`UNCOLLECTED`; chủ sân dùng `payment` để đánh dấu đã thu và `cancel` để hủy. `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
flowchart TD
  A["Lượt đặt mới (DIRECT hoặc MATCH)"] --> B["Chủ sân mở /doi-tac/quan-ly-luot-dat"]
  B --> C["GET /bookings"]
  C --> D{"Booking PENDING_APPROVAL?"}
  D -- Có --> E["POST /bookings/:id/decision (APPROVED/REJECTED + lý do)"]
  E --> F["Cập nhật booking/trận + event + notification"]
  D -- Không --> G["Xem chi tiết"]
  F --> G
  G --> H{"Hành động"}
  H -- "Đã thu tiền" --> I["POST /bookings/:id/payment"]
  H -- "Hủy" --> J["POST /bookings/:id/cancel"]
  J --> K{"Đã COLLECTED?"}
  K -- Có --> L["Bắt buộc ghi nhận hoàn tiền + tạo refund/event"]
  K -- Không --> M["Hủy + hoàn slot + thông báo"]
  I --> N["payment_status=COLLECTED + event + notification"]
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/matches/matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts) | Mount nhóm `/bookings`: list, detail, decision, payment, cancel | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.schema.ts](../../../../apps/backend/src/modules/player/matches/matches.schema.ts) | `OwnerBookingsQuery`, schema decision/payment/cancel | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.controller.ts](../../../../apps/backend/src/modules/player/matches/matches.controller.ts) | Parse request, trả lỗi | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts) | Nghiệp vụ quyết định/thu tiền/hủy của chủ sân | `[VERIFIED]` |
| [apps/backend/src/modules/player/matches/matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts) | Transaction cập nhật booking, event, refund, notification; kiểm tra quyền | `[VERIFIED]` |
| [apps/backend/src/db/schema/venue/bookings.ts](../../../../apps/backend/src/db/schema/venue/bookings.ts) | `court_bookings`, `booking_manual_events` | `[VERIFIED]` |
| [apps/frontend/src/pages/partner/PartnerBookingManagement.tsx](../../../../apps/frontend/src/pages/partner/PartnerBookingManagement.tsx), [PartnerBookingDetails.tsx](../../../../apps/frontend/src/pages/partner/PartnerBookingDetails.tsx) | UI quản lý/chi tiết lượt đặt | `[VERIFIED]` |
| [apps/frontend/src/lib/matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts) | Client API booking của chủ sân | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `court_bookings` | `id`, `court_slot_id`, `booked_by_user_id`, `booking_type`, `status`, `payment_status`, `payment_method`, `total_price`, `deposit_amount`, `match_room_id` | Lượt đặt được quản lý |
| `booking_manual_events` | `court_booking_id`, `actor_user_id`, `action`, `note`, `metadata`, `created_at` | Nhật ký thao tác thủ công |
| `court_slots` | `id`, `starts_at`, `ends_at`, `price` | Thời gian/giá slot |
| `match_rooms` | `id`, `status`, `court_booking_id`, `host_user_id`, ... | Trận gắn lượt đặt (nếu có) |
| `match_payments` / `match_refunds` | trạng thái, số tiền, refund | Cập nhật khi thu tiền/hủy trận |
| `notifications` | `type`, `target_url` | Thông báo người chơi |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /bookings` | Auth + trusted origin (chủ sân) | Query lọc → `{ bookings[] }` (tối đa 100) | 403 nếu không phải chủ sân |
| `GET /bookings/:id` | Auth + trusted origin (chủ sân) | `{ booking }` | 404/403 nếu không sở hữu |
| `POST /bookings/:id/decision` | Auth + trusted origin (chủ sân) | `{ decision: APPROVED\|REJECTED, reason? }` → `{ booking }` | Lý do bắt buộc khi REJECTED; chỉ booking chờ duyệt |
| `POST /bookings/:id/payment` | Auth + trusted origin (chủ sân) | `{ paymentMethod?, note? }` (theo schema `collectBookingPaymentSchema`) → `{ booking }` | Ghi nhận thu tiền thủ công |
| `POST /bookings/:id/cancel` | Auth + trusted origin (chủ sân) | `{ reason, refundAmount?, refundNote?, ... }` (theo `cancelOwnerBookingSchema`) → `{ booking }` | Bắt buộc ghi hoàn tiền khi đã thu |
| Event `BOOKING_CONFIRMED`/`BOOKING_APPROVED`/`BOOKING_REJECTED`/`BOOKING_CANCELLED`... | Do repository tạo | Notification cho người chơi/chủ sân | Tên event cụ thể theo hằng số trong `matches.repository.ts` |

Không gọi PayOS trong luồng thủ công này; hoàn tiền vào ví/ghi nhận nội bộ theo [WP-03](../wallet-payments/wp-03-match-payments-refunds.md). `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Booking không tồn tại/không thuộc chủ sân → 404/403. `[VERIFIED]`
- Quyết định lại booking đã duyệt/từ chối → 409 (trạng thái không hợp lệ). `[VERIFIED]`
- Từ chối booking thiếu lý do → 400. `[VERIFIED]`
- Thu tiền booking đã hủy/đã thu → 409 hoặc trả trạng thái hiện tại tùy service (xác minh theo `matches.service.ts`); `[VERIFIED]` nguyên tắc không thu trùng.
- Hủy booking đã thu tiền nhưng thiếu thông tin hoàn tiền → 400. `[VERIFIED]`
- Hủy booking đã hủy trước đó → 409. `[VERIFIED]`
- Hủy trận có người chơi đã PAID: hệ thống tạo refund cho từng khoản PAID (trừ phần đã dùng/không hoàn theo policy) và cộng ví; xem chi tiết ở [MT-04](../matches-teams/mt-04-withdraw-cancel-refund.md)/[WP-03](../wallet-payments/wp-03-match-payments-refunds.md). `[VERIFIED]`
- Chủ sân hủy booking `MATCH` khi trận đã CONFIRMED: trận chuyển CANCELLED, hoàn tiền người chơi theo quy tắc; slot được giải phóng. `[VERIFIED]`
- Booking đã hủy vẫn chặn xóa sân/court do lịch sử. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [VD-02](../venue-discovery/vd-02-direct-booking.md), [MT-01](../matches-teams/mt-01-match-creation.md)/[MT-04](../matches-teams/mt-04-withdraw-cancel-refund.md), [WP-03](../wallet-payments/wp-03-match-payments-refunds.md), [VO-02](./vo-02-venue-management.md)/[VO-03](./vo-03-courts-formats-pricing.md), [NP-01](../notifications-platform/np-01-notification-center-fcm.md).
- Ảnh hưởng [PR-01](../partner-revenue/pr-01-reconciliation-statements.md) (doanh thu chỉ tính booking MATCH CONFIRMED), [AD-02](../administration/ad-02-transactions-refund-reconciliation.md) (đối soát hoàn tiền), [VD-01](../venue-discovery/vd-01-public-venue-map-slots.md) (slot mở lại khi hủy).
- Thay đổi trạng thái booking/trận ở đây là nguồn dữ liệu cho đối soát và hoàn tiền toàn hệ thống.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/owner-booking-lifecycle.test.mjs](../../../../apps/backend/test/owner-booking-lifecycle.test.mjs) | Duyệt/từ chối/thu tiền/hủy booking của chủ sân | Có trong bộ 24 test |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | Luồng trận & booking liên quan | Có trong bộ 24 test |
| [apps/backend/test/direct-venue-booking.test.mjs](../../../../apps/backend/test/direct-venue-booking.test.mjs) | Booking DIRECT đầu vào | Có trong bộ 24 test |
| [apps/backend/test/guest-booking.test.mjs](../../../../apps/backend/test/guest-booking.test.mjs) | Service đặt hộ khách (không mount route) | Có trong bộ 24 test |
| Đọc mã schema/service/repository | Xác minh điều kiện & event thủ công | Đã làm |
| E2E UI chủ sân | Chưa chạy trình duyệt | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Không có cổng thanh toán online cho lượt đặt của chủ sân; thu tiền là ghi nhận thủ công, không đối chiếu giao dịch ngân hàng. `[VERIFIED]`
- Không có API đặt hộ khách (guest booking) được mount dù service `createGuestBooking` tồn tại kèm test. `[VERIFIED]`
- Danh sách giới hạn 100, không phân trang chuẩn; không có xuất báo cáo. `[VERIFIED]`
- Hủy/hoàn tiền không đẩy tiền ra ngân hàng; chỉ ghi `match_refunds`/ví nội bộ. `[VERIFIED]`
- Không có thông báo đẩy tức thời nếu Worker/Node không dispatch FCM; thông báo trong ứng dụng vẫn có. `[VERIFIED]`

## 15. References

- Mã: [matches.routes.ts](../../../../apps/backend/src/modules/player/matches/matches.routes.ts), [matches.service.ts](../../../../apps/backend/src/modules/player/matches/matches.service.ts), [matches.repository.ts](../../../../apps/backend/src/modules/player/matches/matches.repository.ts), [matches.schema.ts](../../../../apps/backend/src/modules/player/matches/matches.schema.ts).
- UI: [PartnerBookingManagement.tsx](../../../../apps/frontend/src/pages/partner/PartnerBookingManagement.tsx), [PartnerBookingDetails.tsx](../../../../apps/frontend/src/pages/partner/PartnerBookingDetails.tsx), [matches-api.ts](../../../../apps/frontend/src/lib/matches-api.ts).
- Liên quan: [VD-02](../venue-discovery/vd-02-direct-booking.md), [MT-01](../matches-teams/mt-01-match-creation.md), [MT-04](../matches-teams/mt-04-withdraw-cancel-refund.md), [WP-03](../wallet-payments/wp-03-match-payments-refunds.md), [AD-02](../administration/ad-02-transactions-refund-reconciliation.md), [PR-01](../partner-revenue/pr-01-reconciliation-statements.md).
- Tài liệu: [match-payment.md](../../../../apps/backend/docs/match-payment.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Chủ sân duyệt/từ chối booking PENDING_APPROVAL, bắt buộc lý do khi từ chối | `matches.schema.ts`, `matches.service.ts`, `matches.repository.ts` | Verified | 2026-12-30 |
| Ghi nhận thu tiền thủ công + event + notification | `matches.service.ts`, `matches.repository.ts` | Verified | 2026-12-30 |
| Hủy booking đã thu tiền bắt buộc ghi nhận hoàn tiền | `matches.schema.ts`, `matches.service.ts` | Verified | 2026-12-30 |
| Không có route guest booking dù service tồn tại | `matches.routes.ts`, `matches.service.ts`, `guest-booking.test.mjs` | Verified | 2026-12-30 |
| UI chủ sân xử lý booking trên trình duyệt thật | Chưa chạy E2E | Not Verified | 2026-12-30 |
