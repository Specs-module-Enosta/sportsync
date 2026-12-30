# 04. Mô hình dữ liệu

Cơ sở dữ liệu: **PostgreSQL (Neon)**, định nghĩa bằng **Drizzle ORM** tại `apps/backend/src/db/schema/` (13 file, **32 bảng**), migration tại `apps/backend/src/db/migrations/`.

Quy ước chung:

- Khoá chính là `uuid` (sinh ngẫu nhiên) trừ bảng `sports` (số nguyên nhỏ) và `platform_settings` (luôn 1 dòng duy nhất).
- Mọi bảng nghiệp vụ có `created_at`/`updated_at` (kiểu `timestamp with time zone`, lưu UTC).
- Tiền lưu `integer` (VND) hoặc `numeric(12,2)`; điểm uy tín `smallint` 0–100.

## 1. Sơ đồ quan hệ rút gọn

```text
users (1) ──< player_sport_profiles >── (1) sports
  │  ├── (1) wallets ──< wallet_transactions
  │  ├── (n) wallet_topups ──< wallet_topup_webhooks
  │  ├── (n) notifications, fcm_device_tokens
  │  ├── (n) venues (owner_user_id) ──< courts ──< court_slots ──< court_bookings
  │  │                                       └── court_schedules (1-1)
  │  ├── (n) match_rooms (host_user_id) ──< match_participants ──< match_attendance
  │  │       │                                   └──< match_reviews (reviewer/reviewee)
  │  │       ├── (n) match_payments ──< match_payment_webhooks
  │  │       │            └── match_refunds (1-1)
  │  │       ├── (n) team_messages, team_chat_reads
  │  │       ├── (n) urgent_player_requests (SOS)
  │  │       └── match_audit_log
  │  ├── (n) reputation_events ──< reputation_appeals
  │  ├── (n) violation_reports (reporter / reported)
  │  └── admin_audit_log, platform_settings
  ├── venues ──< reconciliation_statements
  └── court_bookings ──< booking_manual_events
```

## 2. Danh sách bảng theo nhóm

### 2.1 Người dùng & hồ sơ (`system/users.ts`) — 2 bảng

| Bảng | Lưu gì | Ghi chú |
| --- | --- | --- |
| `users` | Tài khoản | `email` (nullable, unique), `username` (unique), `phone` (unique, chuẩn hoá 0xxxxxxxxx), `password_hash`, `auth_version` (tăng khi đổi mật khẩu), `display_name`, `bio`, `ready_to_play`, `role` (`PLAYER`/`VENUE_OWNER`/`ADMIN`), `status` (`ACTIVE`/`LOCKED`...), `reputation_score` (mặc định 85, 0–100), `reputation_updated_at` |
| `player_sport_profiles` | Trình độ từng môn của người chơi | `skill_level` 0.0–10.0, `assessment_source`, `assessed_at`, `last_assessed_by_review_id` |

### 2.2 Thể thao (`public/sports.ts`) — 1 bảng

| Bảng | Lưu gì |
| --- | --- |
| `sports` | Mã môn (`FOOTBALL`, `PICKLEBALL`, `BADMINTON`), tên, `is_active`, cấu hình mặc định: `default_deposit_amount`, `hold_minutes`, `cutoff_minutes`, `settlement_timeout_minutes` |

### 2.3 Cụm sân & sân (`venue/venues.ts`) — 4 bảng

| Bảng | Lưu gì | Ghi chú |
| --- | --- | --- |
| `venues` | Cụm sân | Chủ sân `owner_user_id`; `name`, `address`, `area_name`, `city` (mặc định "Da Nang"); `latitude/longitude`; `image_url/image_public_id` (Cloudinary); `status`; `open_time`/`close_time` (mặc định 00:00–24:00); thông tin duyệt/đình chỉ (`suspended_at`, `suspended_by_user_id`, `suspension_reason`, `reviewed_at`, `reviewed_by_user_id`, `review_note`) |
| `courts` | Sân con | `venue_id`, `sport_id`, `name`, `surface_type`, `match_formats` (mảng JSON: 1v1, 2v2, 5v5, 7v7, 11v11), `status` (`ACTIVE`/`MAINTENANCE`/`INACTIVE`) |
| `court_slots` | Khung giờ của sân | `court_id`, `starts_at`, `ends_at`, `price`; thông tin khoá thủ công: `locked_at`, `lock_reason`, `locked_by_user_id` |
| `court_schedules` | Lịch tuần sinh slot tự động | 1 dòng/sân; `enabled`, `days` (JSON: thứ, giờ mở/đóng, thời lượng, giá), `closed_dates` (JSON ngày nghỉ) |

### 2.4 Đặt sân (`venue/bookings.ts`) — 2 bảng

| Bảng | Lưu gì | Ghi chú |
| --- | --- | --- |
| `court_bookings` | Lượt giữ sân | `court_slot_id`, `match_room_id` (các slot phụ của trận nhiều slot), `booked_by_user_id`, `booking_type` (`MATCH`/`GUEST`/`DIRECT`), `status` (`PENDING_APPROVAL`, `APPROVED`, `CONFIRMED`, `REJECTED`, `CANCELLED`, `EXPIRED`), `total_price`, `deposit_amount`, `hold_expires_at`; thông tin khách: `guest_name`, `guest_phone`, `note`; thanh toán thủ công: `payment_method`, `payment_status` |
| `booking_manual_events` | Lịch sử ghi nhận thu/hoàn tiền thủ công của chủ sân | `booking_id`, `actor_user_id`, `action`, `payment_method`, `amount`, `reference`, `note` |

Ràng buộc quan trọng: **unique index một phần** trên `court_bookings.court_slot_id` cho các trạng thái `PENDING_APPROVAL/APPROVED/CONFIRMED` — chống 2 booking cùng giữ một slot.

### 2.5 Trận đấu / đội (`player/matches.ts`) — 4 bảng

| Bảng | Lưu gì | Ghi chú |
| --- | --- | --- |
| `match_rooms` | Phòng trận/đội | Chủ kèo `host_user_id`; `court_booking_id` (1-1, nullable nếu địa điểm tự nhập); `location_type` (`PARTNER_VENUE`/`MANUAL`); `sport_id`; `location_name`, `location_address`; `team_name`, `description`, `play_type` (`FIND_PLAYERS`/`FRIENDLY`), `level`; `starts_at`, `ends_at`; `min_players`, `max_players`; `min_level`, `max_level`; `cutoff_at`; các thông số chụp lại lúc tạo: `hold_minutes`, `settlement_timeout_minutes`, `deposit_amount`, `court_price`; `settlement_deadline`; `cancel_reason`, `closed_at`, `status`; thông tin ẩn bởi admin (`hidden_at`, `hidden_by_user_id`, `hidden_reason`) |
| `match_participants` | Thành viên trận | `match_room_id`, `user_id`, `status` (`HOST`, `HOLD`, `PAID`, `WAITLISTED`, `WITHDRAWN`, `REMOVED`, `CANCELLED`, `EXPIRED`), `waitlist_position`, `joined_at`, `hold_expires_at`, `left_at` |
| `match_attendance` | Điểm danh | 1 dòng/thành viên; `attendance_status` (`PRESENT`/`ABSENT`/`LATE`), `checked_by_user_id`, `checked_at`, `note` |
| `match_reviews` | Đánh giá sau trận | `match_room_id`, `reviewer_participant_id`, `reviewee_participant_id`, `rating` 1–5, `comment`, `recommended_level` 0–10, trạng thái kiểm duyệt (`moderation_status`, `moderation_note`, `moderated_at`, `moderated_by_user_id`) |

### 2.6 Thanh toán & hoàn tiền trận (`player/payments.ts`) — 4 bảng

| Bảng | Lưu gì | Ghi chú |
| --- | --- | --- |
| `match_payments` | Giao dịch thanh toán của trận | `match_room_id`, `user_id`, `match_participant_id`, `kind` (`DEPOSIT`/`SETTLEMENT`), `amount`, `order_code` (unique với PayOS), `status`, `checkout_url`, `qr_code`, `expires_at`, `paid_at`, `method` (`PAYOS`/`WALLET`), `refunded_amount` |
| `match_payment_webhooks` | Log webhook PayOS cho trận | `payment_id`, `event_key` (unique chống trùng), `status` (`PROCESSED`/`NEEDS_RECONCILIATION`...), `amount`, thời điểm nhận/xử lý |
| `match_refunds` | Hoàn tiền | 1-1 với payment; `amount`, `reason`, `status`, thông tin đối soát thủ công của admin (`reconciliation_status`, `reconciliation_note`, người/timing yêu cầu & xử lý) |
| `match_audit_log` | Nhật ký thao tác trên trận | `match_room_id`, `actor_user_id`, `action`, `details`, `created_at` |

### 2.7 Ví (`player/wallets.ts`) — 4 bảng

| Bảng | Lưu gì | Ghi chú |
| --- | --- | --- |
| `wallets` | Ví | `wallet_type` (`PERSONAL`...), `user_id` (unique, 1 ví/tài khoản), `match_room_id`, `balance`, `status` (`ACTIVE`) |
| `wallet_transactions` | Lịch sử giao dịch ví | `from_wallet_id`, `to_wallet_id`, `initiated_by_user_id`, liên kết `match_participant_id`, `court_booking_id`, `match_payment_id`, `transaction_type` (nạp, thanh toán cọc/quyết toán, hoàn tiền...), `amount`, `status`, `description` |
| `wallet_topups` | Lệnh nạp tiền | `user_id`, `amount`, `order_code` (unique), `status` (`PENDING`/`PAID`/`EXPIRED`/`NEEDS_RECONCILIATION`...), `checkout_url`, `qr_code`, `expires_at`, `paid_at` |
| `wallet_topup_webhooks` | Log webhook nạp tiền | `topup_id`, `event_key` (unique), `status`, `amount`, thời điểm |

### 2.8 Uy tín (`player/reputation.ts`) — 1 bảng

| Bảng | Lưu gì |
| --- | --- |
| `reputation_events` | Lịch sử thay đổi điểm uy tín: `user_id`, `score_delta`, `score_before`, `score_after`, `reason`, `event_type`, `idempotency_key` (unique), liên kết `match_review_id`, `match_participant_id`, `created_by_user_id` |

### 2.9 SOS (`player/player.ts`) — 1 bảng

| Bảng | Lưu gì |
| --- | --- |
| `urgent_player_requests` | Yêu cầu tìm người gấp: `host_user_id`, `match_room_id`, `needed_players`, `radius_km`, `status` (`OPEN`/`CLOSED`), `closed_at` |

### 2.10 Chat nhóm (`player/chat.ts`) — 2 bảng

| Bảng | Lưu gì |
| --- | --- |
| `team_messages` | Tin nhắn theo trận: `match_room_id`, `sender_user_id`, `body`, `deleted_at` (xoá mềm) |
| `team_chat_reads` | Đánh dấu đã đọc: unique (`match_room_id`, `user_id`), `last_read_at` |

### 2.11 Thông báo (`system/notifications.ts`) — 2 bảng

| Bảng | Lưu gì | Ghi chú |
| --- | --- | --- |
| `notifications` | Thông báo trong ứng dụng | `user_id`, `type`, `category`, `title`, `body`, `read_at`; liên kết `match_room_id`, `court_booking_id`, `entity_type/id`, `target_url` (chỉ đường dẫn nội bộ cùng origin); `dedupe_key` (unique, chống trùng); trạng thái gửi push: `push_claimed_at`, `push_sent_at` |
| `fcm_device_tokens` | Token thiết bị nhận push | `user_id`, `token` (unique), `device_label`, `active`, `last_used_at` |

### 2.12 Doanh thu / đối soát (`venue/revenue.ts`) — 1 bảng

| Bảng | Lưu gì | Ghi chú |
| --- | --- | --- |
| `reconciliation_statements` | Bảng kê nửa tháng của cụm sân | Unique (`venue_id`, `period_key`); `period_start/end`; `booking_count`, `court_revenue`, `service_fee_rate_bps` (500 = 5%), `service_fee`, `reconciliation_amount`; `status` (`PENDING_PARTNER_CONFIRMATION`/`DISPUTED`/`CONFIRMED`); thông tin chủ sân xác nhận/khiếu nại; kết quả xử lý của admin (`resolution`: `CONFIRMED`/`RETURNED`, ghi chú, người, thời điểm) |

Số liệu trong bảng kê là **snapshot bất biến**: tạo lần đầu khi kỳ đã kết thúc và có ít nhất 1 booking hợp lệ; về sau không bị tính lại.

### 2.13 Quản trị (`admin/admin.ts`) — 4 bảng

| Bảng | Lưu gì | Ghi chú |
| --- | --- | --- |
| `admin_audit_log` | Nhật ký thao tác admin | `actor_user_id`, `entity_type`, `entity_id`, `action`, `note`, `created_at` |
| `violation_reports` | Báo cáo vi phạm | `reporter_user_id`, `reported_user_id`, `match_room_id` (nullable), `category`, `description`, `status` (`PENDING`/`UNDER_VERIFICATION`/`CLOSED`), `resolution_note`, `handled_by_user_id`, thời điểm |
| `reputation_appeals` | Kháng nghị điểm uy tín | `user_id`, `reputation_event_id`, `reason`, `evidence`, `status` (`PENDING`...), `decision_note`, `decided_by_user_id`, `decided_at` |
| `platform_settings` | Cấu hình hệ thống (1 dòng, `id = true`) | `system_name`, `support_email`, `support_phone`, khung bảo trì (`maintenance_*`); tham số: `payment_timeout_minutes`, `withdrawal_cutoff_hours`, `booking_cancel_cutoff_hours`; `cancellation_policy`; bản nháp `draft` (JSON) + `last_apply_note`, `last_applied_at/by` |

Tổng: 2 + 1 + 4 + 2 + 4 + 4 + 4 + 1 + 1 + 2 + 2 + 1 + 4 = **32 bảng**.

## 3. Các trạng thái quan trọng (để đọc báo cáo/DB)

### 3.1 Cụm sân (`venues.status` + `suspended_at`)

```text
[Tạo mới] -> ACTIVE (tự động)
ACTIVE --(chủ sân đóng)--> CLOSED --(chủ sân mở lại)--> ACTIVE
ACTIVE --(admin đình chỉ, suspended_at != null)--> INACTIVE --(admin khôi phục)--> ACTIVE
PENDING_REVIEW (chỉ còn dữ liệu cũ) --(admin duyệt)--> ACTIVE / INACTIVE
```

### 3.2 Trận đấu (`match_rooms.status`) & thành viên (`match_participants.status`)

- Trận: `DRAFT` (chờ chủ kèo trả cọc) → `OPEN` (đang mở) → có thể `PENDING_SETTLEMENT` (chờ quyết toán) → `CONFIRMED` (đủ điều kiện) → `COMPLETED`/`CLOSED`; hoặc `CANCELLED`/`EXPIRED`.
- Thành viên: `HOST` (chủ kèo, luôn chiếm 1 chỗ) → người tham gia `HOLD` (giữ chỗ có hạn) → `PAID` (đã trả) → có thể `WITHDRAWN`/`REMOVED`/`CANCELLED`/`EXPIRED`; danh sách chờ `WAITLISTED`.

### 3.3 Booking sân (`court_bookings`)

- `booking_type`: `MATCH` (gắn trận), `GUEST` (chủ sân ghi khách — chỉ dữ liệu cũ), `DIRECT` (người chơi tự đặt không qua trận, `CONFIRMED`, chưa thu tiền).
- Trạng thái: `PENDING_APPROVAL` → `APPROVED` → `CONFIRMED`; hoặc `REJECTED`, `CANCELLED`, `EXPIRED`.

### 3.4 Thanh toán / hoàn tiền

- `match_payments.status`: `PENDING` → `PAID` (qua PayOS hoặc ví); có thể bị huỷ/hết hạn. `method`: `PAYOS`/`WALLET`.
- `match_refunds.status`: `PENDING` → `COMPLETED`/`FAILED`/`CANCELLED`; đối soát thủ công bởi admin qua `reconciliation_*`.
- `wallet_topups.status`: `PENDING` → `PAID`; `EXPIRED`; dữ liệu lệch từ PayOS → `NEEDS_RECONCILIATION` (không tự cộng tiền).

### 3.5 Bảng kê doanh thu

`PENDING_PARTNER_CONFIRMATION` --(chủ sân xác nhận)--> `CONFIRMED`
`PENDING_PARTNER_CONFIRMATION` --(chủ sân khiếu nại)--> `DISPUTED` --(admin CONFIRM)--> `CONFIRMED`
`DISPUTED` --(admin RETURN kèm ghi chú)--> `PENDING_PARTNER_CONFIRMATION`

## 4. Migration (thay đổi cấu trúc DB)

- Thư mục `apps/backend/src/db/migrations/` gồm:
  - `0000_baseline.sql`: tạo toàn bộ schema gốc.
  - Các migration bổ sung đánh số kèm thư mục con theo miền: `player/0001_wallet_payment.sql`, `venue/0002_venue_coordinates_and_match_formats.sql`, `system/0003_notification_center.sql`, `system/0004_account_venue_completion.sql`, `venue/0005_venue_images_and_match_room.sql`, `venue/0006_restore_match_room_team_columns.sql`, `player/0007_restore_match_room_columns.sql`, `player/0008_team_chat.sql`, `player/0009_backfill_user_wallets.sql`.
- Trước khi chạy `drizzle-kit migrate`, script `src/db/sync-baseline-migrations.mjs` đồng bộ baseline.
- CI **từ chối** migration có câu lệnh phá huỷ (`DROP TABLE`, `TRUNCATE`, `DELETE FROM`, `ALTER TABLE ... DROP COLUMN`).
- Quy trình thay đổi DB: sửa file schema → `npm run db:generate` → review SQL sinh ra → commit → CI kiểm tra trên PostgreSQL tạm → khi deploy, migration tự chạy trước khi Worker được triển khai.
- **Không chạy `db:migrate` thủ công vào production** nếu chưa xác nhận đúng database/branch (biến `DATABASE_URL` trong `.env` cục bộ có thể trỏ vào DB thật).

## 5. Dữ liệu mồi (seed)

`npm run db:seed` chạy 4 seed idempotent (chạy lại không nhân đôi, có thể ghi đè một số giá trị):

| Seed | Lệnh | Tạo gì |
| --- | --- | --- |
| Tài khoản | `db:seed:accounts` | 3 tài khoản demo (`PLAYER`, `VENUE_OWNER`, `ADMIN`) với email `*@sportsync.dev`, mỗi tài khoản có ví cá nhân (tài khoản player demo có số dư ban đầu 10.000.000 VND); mật khẩu demo lấy theo tài liệu `apps/backend/README.md` — **phải đổi trước khi dùng công khai** |
| Môn thể thao | `db:seed:sports` | 3 môn `FOOTBALL`, `PICKLEBALL`, `BADMINTON` nếu thiếu |
| Cài đặt nền tảng | `db:seed:settings` | 1 dòng `platform_settings` mặc định nếu chưa có |
| Sân demo | `db:seed:venues` | 3 cụm sân `ACTIVE` của tài khoản owner demo (bóng đá, cầu lông, pickleball), sân con và slot 17:00–20:00 cho 7 ngày tới |

Lưu ý vận hành: pipeline deploy hiện **có chạy `npm run db:seed`** sau migration ở cả staging và production, nên các tài khoản/sân demo sẽ tồn tại ở môi trường thật nếu không thay đổi quy trình này.
