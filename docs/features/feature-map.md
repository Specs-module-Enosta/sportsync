# Bản đồ tính năng & phụ thuộc

Tài liệu này trả lời: các miền tính năng liên quan nhau thế nào, dữ liệu/dịch vụ nào là điểm chung, và thay đổi ở một miền sẽ lan sang đâu. Danh sách đầy đủ 36 tính năng nằm ở [feature-catalog.md](./feature-catalog.md).

## 1. Bản đồ miền tổng quát

```mermaid
flowchart TB
  subgraph Public["Khách / Công khai"]
    ACC["Tài khoản & Truy cập"]
    VD["Khám phá sân & Đặt sân trực tiếp"]
  end
  subgraph Core["Người chơi"]
    MTH["Trận đấu, đội & cộng tác"]
    WP["Ví & Thanh toán"]
    TC["Uy tín & Cộng đồng"]
  end
  subgraph Supply["Chủ sân / Đối tác"]
    VO["Vận hành chủ sân"]
    PR["Doanh thu đối tác"]
  end
  subgraph Platform["Nền tảng & Quản trị"]
    NP["Thông báo & Nền tảng"]
    AD["Quản trị hệ thống"]
    OI["Vận hành & Tích hợp"]
  end

  ACC --> VD
  ACC --> MTH
  ACC --> WP
  VD --> VO
  VD --> WP
  MTH --> WP
  MTH --> TC
  MTH --> NP
  MTH --> VO
  WP --> PR
  VO --> PR
  TC --> AD
  PR --> AD
  NP --> AD
  OI -. "hạ tầng, cron, DB, dịch vụ ngoài" .-> ACC
  OI -.-> VD
  OI -.-> MTH
  OI -.-> WP
  OI -.-> NP
```

## 2. Ma trận phụ thuộc giữa các miền

Ký hiệu: `→` phụ thuộc trực tiếp (gọi API/đọc-ghi dữ liệu), `⇢` phụ thuộc gián tiếp qua sự kiện/thông báo/dịch vụ nền.

| Miền nguồn | Phụ thuộc vào | Bản chất phụ thuộc |
| --- | --- | --- |
| Tài khoản & Truy cập | Ví & Thanh toán (ví tạo cùng đăng ký), Thông báo (thông báo chào mừng) | `POST /users/signUp` tạo `users` + `wallets` + `notifications` trong một transaction |
| Khám phá sân & Đặt sân | Vận hành chủ sân (venue/court/slot), Ví & Thanh toán (giá/thanh toán trận), Tài khoản (phiên, vai trò) | Đọc `venues`, `courts`, `court_slots`, `court_bookings`; đặt trực tiếp ghi `court_bookings` |
| Vận hành chủ sân | Khám phá sân (geocode/Nominatim, ảnh Cloudinary), Ví & Thanh toán (lượt đặt, hoàn tiền), Thông báo (thông báo chủ sân) | Quản lý venue/court/slot; xử lý `court_bookings`; ghi notification; cron sinh slot |
| Trận đấu, đội & cộng tác | Ví & Thanh toán (cọc, quyết toán, hoàn tiền), Vận hành chủ sân (slot, duyệt lượt đặt), Uy tín (đánh giá/điểm), Thông báo, Chat | Tạo `match_rooms` gắn `court_bookings`; gọi PayOS/ví; ghi reputation; tạo notification |
| Ví & Thanh toán | PayOS (link/webhook/đối soát), Tài khoản (ví), Trận đấu (mục đích thanh toán), Quản trị (đối soát) | Ghi `wallets`, `wallet_transactions`, `wallet_topups`, `match_payments`, `match_refunds` |
| Doanh thu đối tác | Ví & Thanh toán / Trận đấu (lượt đặt `MATCH` + `CONFIRMED`), Quản trị (xử lý khiếu nại) | Sinh `reconciliation_statements` từ `court_bookings`/`court_slots`/`courts`; không chuyển tiền thật |
| Uy tín & Cộng đồng | Trận đấu (thành viên, trạng thái PAID/HOLD, khung giờ), Tài khoản (hồ sơ), Quản trị (duyệt) | Ghi `match_reviews`, `reputation_events`, `violation_reports`, `reputation_appeals` |
| Thông báo & Nền tảng | Tất cả module nghiệp vụ (nguồn tạo notification), FCM, Tài khoản (tokens), Quản trị | Lưu `notifications`; cron/FCM đẩy push; cấu hình `platform_settings` chi phối toàn hệ thống |
| Quản trị hệ thống | Tất cả module nghiệp vụ, Audit log, Thông báo | Đọc/ghi trạng thái user, team, venue, refund; ghi `admin_audit_log`; phát notification |
| Vận hành & Tích hợp | Neon, PayOS, FCM, Cloudinary, Nominatim/OSM, Cloudflare, Vercel, GitHub Actions | Health, middleware, cron, migration/seed, CI/CD |

## 3. Luồng giá trị chính (value flows)

### 3.1 Từ khách đến lượt đặt sân

```mermaid
flowchart LR
  A["Khách xem sân/bản đồ/khung giờ"] --> B["Đăng ký / đăng nhập (ACC-01)"]
  B --> C["Đặt sân trực tiếp (VD-02)"]
  C --> D["Chủ sân thấy lượt đặt (VO-06)"]
  D --> E["Chủ sân duyệt/thu tiền/hủy"]
  C --> F["Thông báo cho người chơi & chủ sân (NP-01)"]
```

Ghi chú: đặt sân trực tiếp hiện tạo booking `CONFIRMED`, `paymentStatus = UNCOLLECTED`; **không** có bước thanh toán online trong luồng này — xem [vd-02-direct-booking.md](./domains/venue-discovery/vd-02-direct-booking.md).

### 3.2 Từ tạo trận đến hoàn tất & uy tín

```mermaid
flowchart TD
  S1["Tạo đội/trận 4 bước (MT-01)"] --> S2["Chủ đội trả cọc -> DRAFT thành OPEN"]
  S2 --> S3["Người chơi khác tham gia giữ chỗ (MT-02)"]
  S3 --> P["Thanh toán cọc/thanh toán phần còn lại (WP-03)"]
  P --> C["Đủ người / đến cutoff -> PENDING_SETTLEMENT/CONFIRMED"]
  C --> Q["Điểm danh QR (MT-03)"]
  Q --> R["Đánh giá sau trận (TC-01) -> điểm uy tín (TC-02)"]
  C --> CAN["Rút lui/hủy -> hoàn tiền ví (MT-04, WP-03)"]
  C --> REV["Lượt đặt MATCH + CONFIRMED -> bảng kê đối tác (PR-01)"]
  C --> CHAT["Chat nhóm (MT-05)"]
```

### 3.3 Từ doanh thu đến đối soát

```mermaid
flowchart LR
  B["Lượt đặt MATCH + CONFIRMED"] --> G["Sinh bảng kê H1/H2 (PR-01)"]
  G --> P["Chủ sân xem, xác nhận hoặc khiếu nại (PR-02)"]
  P --> A["Quản trị viên xử lý khiếu nại"]
  A --> D["Ghi nhận CONFIRMED/RETURNED + audit"]
  D --> N["Thông báo & lịch sử (NP-01)"]
```

## 4. Điểm phụ thuộc dùng chung (shared dependencies)

| Thành phần | Được dùng bởi | Ghi chú |
| --- | --- | --- |
| `requireAuth`, `optionalAuth` + cookie `sportsync_session` | Hầu hết route cần đăng nhập; `GET /public/teams` dùng `optionalAuth` | Khóa tài khoản (`LOCKED`) và `authVersion` làm phiên mất hiệu lực |
| `requireTrustedOrigin` | Mọi mutation quan trọng (auth, courts, matches, wallets, chat, admin, ...) | Chặn request ghi thiếu `Origin` hợp lệ; GET/HEAD/OPTIONS bỏ qua |
| `maintenanceMiddleware` + `platform_settings` | Toàn bộ route trừ danh sách miễn trừ | Cấu hình bảo trì ảnh hưởng mọi hành vi người dùng |
| `createNotification` | Đăng ký, sân, trận, ví, đối soát, quản trị | Ghi `notifications`, đẩy FCM qua cron/dispatch |
| `withDb` + Drizzle schema 32 bảng | Toàn backend | Một số truy vấn inner join `court_bookings` khiến trận `MANUAL` bị loại khỏi một số danh sách |
| `admin_audit_log` | Duyệt sân, khóa người chơi, ẩn đội, đối soát hoàn tiền, settings, broadcast, ... | Không ghi audit cho một số thao tác (ví dụ kiểm duyệt đánh giá? — xem tài liệu tính năng) |
| PayOS | Nạp ví, cọc/quyết toán trận, webhook, đối soát chủ động | Webhook dùng chung một endpoint `/payments/payos/webhook` |
| FCM | Thông báo đẩy | Token lưu `fcm_device_tokens`; cron mỗi phút / dispatch sau request |
| Cloudinary | Ảnh bìa cụm sân | Thiếu cấu hình -> 503 khi upload |
| Nominatim/OSM | Geocode địa chỉ sân, bản đồ Leaflet | Giới hạn tần suất, lazy backfill tối đa 1 lượt/request |
| VN timezone (`Asia/Ho_Chi_Minh`) | Khung giờ, cutoff, tháng nạp ví, kỳ đối soát, thống kê ngày | Nhiều logic dùng offset cố định +07:00 |

## 5. Rủi ro lan truyền khi thay đổi

| Nếu thay đổi... | Cần rà soát... |
| --- | --- |
| Cấu trúc `users` / trạng thái tài khoản | ACC-01/02/03, mọi guard vai trò, AD-01, NP-01, OI-02 |
| `platform_settings` / maintenance | NP-02, OI-01, ACC-01 (miễn trừ bảo trì), toàn bộ UI banner/footer |
| `court_slots` / `court_bookings` | VD-01/02, VO-03/04/05/06, MT-01/02/04, PR-01/02, WP-03 |
| `match_rooms` trạng thái & cutoff | MT-01/02/03/04, WP-03, TC-01/02, PR-01, AD-01, OI-01 |
| `match_payments` / `match_refunds` / `wallet_transactions` | WP-01/02/03, MT-02/04, AD-02, PR-01 |
| Công thức phí / phạm vi đối soát | PR-01/02, AD-02, tài liệu tài chính |
| `venue.status` / duyệt sân | VO-02/06, VD-01/02, AD-03, PR-01 |
| Trạng thái đánh giá/uy tín | TC-01/02, ACC-03, AD-01, MT-02 |
| Route/auth middleware | ACC-01, OI-01, tất cả feature có API |
| FCM/PayOS/Cloudinary/Nominatim | NP-01, WP-02/03, VO-02, VD-01, OI-03 |

## 6. Liên kết sang miền

- [Tài khoản & Truy cập](./domains/accounts-access/overview.md)
- [Khám phá sân & Đặt sân trực tiếp](./domains/venue-discovery/overview.md)
- [Vận hành chủ sân](./domains/venue-owner/overview.md)
- [Trận đấu, đội & cộng tác](./domains/matches-teams/overview.md)
- [Ví & Thanh toán](./domains/wallet-payments/overview.md)
- [Doanh thu đối tác](./domains/partner-revenue/overview.md)
- [Uy tín & Cộng đồng](./domains/trust-community/overview.md)
- [Thông báo & Nền tảng](./domains/notifications-platform/overview.md)
- [Quản trị hệ thống](./domains/administration/overview.md)
- [Vận hành & Tích hợp](./domains/operations-integrations/overview.md)
