# Tổng quan miền: Trận đấu, đội & cộng tác (`matches-teams`)

## 1. Phạm vi

Vòng đời đội/trận của người chơi: tạo đội 4 bước, mở trận & thu cọc, khám phá trận, tham gia/giữ chỗ/danh sách chờ, quản lý đội trưởng, điểm danh QR, rút lui/hủy & hoàn tiền, chat nhóm và SOS tìm người chơi gấp. Thanh toán/hoàn tiền chi tiết được tài liệu hóa ở miền [Ví & Thanh toán](../wallet-payments/overview.md) và được tham chiếu chéo.

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| MT-01 | Tạo trận/đội 4 bước & cọc mở trận | Implemented | [mt-01-match-creation.md](./mt-01-match-creation.md) |
| MT-02 | Khám phá trận, tham gia giữ chỗ & danh sách chờ | Implemented | [mt-02-match-discovery-join-waitlist.md](./mt-02-match-discovery-join-waitlist.md) |
| MT-03 | Quản lý đội trưởng & điểm danh QR | Implemented | [mt-03-captain-management-qr-checkin.md](./mt-03-captain-management-qr-checkin.md) |
| MT-04 | Rút lui, hủy trận & hoàn tiền | Implemented | [mt-04-withdraw-cancel-refund.md](./mt-04-withdraw-cancel-refund.md) |
| MT-05 | Chat nhóm đội | Implemented | [mt-05-team-chat.md](./mt-05-team-chat.md) |
| MT-06 | SOS tìm người chơi gấp | Implemented | [mt-06-urgent-sos.md](./mt-06-urgent-sos.md) |

## 3. Trạng thái & khái niệm cốt lõi

- `match_rooms.status`: `DRAFT` → `OPEN` → `PENDING_SETTLEMENT` → `CONFIRMED` (hoặc `CANCELLED`/`EXPIRED`/`CLOSED` tùy luồng). `DRAFT` chỉ chủ đội thấy; chỉ chuyển `OPEN` khi chủ đội thanh toán cọc.
- `match_rooms.locationMode`: `PARTNER_VENUE` (gắn lượt đặt sân đối tác, nhiều slot liên tiếp tối đa 6) hoặc `MANUAL` (địa điểm tự nhập, không có `court_booking`).
- `match_participants.status`: `HOST`, `HOLD` (giữ chỗ có hạn), `PAID`, `WAITLISTED`, `CANCELLED`, `EXPIRED`, `REMOVED`...
- `match_rooms.hiddenAt`: bị quản trị viên ẩn khỏi công khai.
- Mọi route `/matches`, `/bookings`, `/players/teams` yêu cầu đăng nhập + trusted origin; hầu hết hành động người chơi yêu cầu vai trò `PLAYER`.

## 4. Quy tắc chung & ràng buộc

- Quy tắc cutoff (`cutoffMinutes` theo môn), hold (`holdMinutes`), cọc mặc định (`defaultDepositAmount`), thời gian quyết toán (`settlementTimeoutMinutes`) lấy từ bảng `sports` (cấu hình bởi admin tại [NP-02](../notifications-platform/np-02-platform-settings-maintenance.md)).
- Chỉ hỗ trợ môn `FOOTBALL`, `PICKLEBALL`, `BADMINTON` đang hoạt động.
- Nhiều truy vấn công khai/quản trị inner join `court_bookings` — trận `MANUAL` bị loại khỏi các danh sách đó (ví dụ public teams, admin teams/transactions). Đây là hành vi hiện tại cần lưu ý khi mở rộng.
- Chat nhóm & điểm danh QR chỉ cho người chơi; QR token ký HMAC bằng `AUTH_SECRET`, hiệu lực 15 phút, cửa sổ điểm danh từ 3 giờ trước đến 24 giờ sau giờ bắt đầu trận.
- Thông báo trong ứng dụng được tạo ở hầu hết bước chuyển trạng thái; push FCM đi qua cron/dispatch ([NP-01](../notifications-platform/np-01-notification-center-fcm.md)).

## 5. Phụ thuộc & khoảng trống

- Phụ thuộc: [Ví & Thanh toán](../wallet-payments/overview.md) (cọc, quyết toán, hoàn tiền), [Vận hành chủ sân](../venue-owner/overview.md) (slot, duyệt booking), [Uy tín](../trust-community/overview.md), PayOS, FCM.
- Bảng chính: `match_rooms`, `match_participants`, `match_attendance`, `match_payments`, `match_payment_webhooks`, `match_refunds`, `match_audit_log`, `team_messages`, `team_chat_reads`, `urgent_player_requests`.
- Hạn chế: một số trang trạng thái frontend là trang tĩnh/minh họa hoặc dùng lại trang thật; chat không realtime (frontend polling); không có test trình duyệt; thông báo không gửi khi một số sự kiện (ví dụ đánh giá) — xem từng tài liệu.

## 6. Tài liệu liên quan

- [Tính năng theo vai trò](../../../technical/03-tinh-nang-theo-vai-tro.md)
- [Mô hình dữ liệu](../../../technical/04-mo-hinh-du-lieu.md)
- [Tài liệu thanh toán trận](../../../../apps/backend/docs/match-payment.md)
- [Thông báo & FCM](../../../notifications.md)
