# Danh mục tính năng (Feature Catalog)

Tổng: **10 miền, 36 tính năng**. Cột `Implementation / Documentation / Verification` dùng thuật ngữ tại [README.md](./README.md#6-thuật-ngữ-trạng-thái). Mọi tài liệu chi tiết nằm trong `domains/<domain>/`.

## 1. Tài khoản & Truy cập (`accounts-access`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ACC-01 | Đăng ký, đăng nhập, phiên & đăng xuất | Khách, Người chơi, Chủ sân | Implemented | Documented | Verified | `/dang-ky`, `/dang-nhap`, `POST /users/signUp`, `/signIn`, `/signOut` | [acc-01-authentication-sessions.md](./domains/accounts-access/acc-01-authentication-sessions.md) |
| ACC-02 | Quản lý mật khẩu & bảo mật tài khoản | Người dùng đã đăng nhập | Partially Implemented | Documented | Verified | `/doi-mat-khau`; `/quen-mat-khau`, `/dat-lai-mat-khau` (chưa có API) | [acc-02-password-account-security.md](./domains/accounts-access/acc-02-password-account-security.md) |
| ACC-03 | Hồ sơ người chơi, trình độ & không gian cá nhân | Người chơi | Implemented | Documented | Verified | `/nguoi-choi/ho-so-ca-nhan`, `/trinh-do-the-thao`, `/tong-quan`, `/doi-cua-toi`, `/lich-su-ghep-tran` | [acc-03-player-profile-skills-dashboard.md](./domains/accounts-access/acc-03-player-profile-skills-dashboard.md) |

## 2. Khám phá sân & Đặt sân trực tiếp (`venue-discovery`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| VD-01 | Khám phá sân công khai, bản đồ & khung giờ | Khách, Người chơi | Implemented | Documented | Verified | `/san-doi-tac`, `/chi-tiet-san`, `/ban-do-san-da-nang`, `/ban-do-san-khach` | [vd-01-public-venue-map-slots.md](./domains/venue-discovery/vd-01-public-venue-map-slots.md) |
| VD-02 | Đặt sân trực tiếp & trạng thái đặt sân | Người chơi | Partially Implemented | Documented | Verified | `/dat-san-chon-khung-gio`, `/nguoi-choi/trang-thai-dat-san`, `POST /bookings/direct` | [vd-02-direct-booking.md](./domains/venue-discovery/vd-02-direct-booking.md) |
| VD-03 | Khám phá đội công khai & tin SOS | Khách, Người chơi | Implemented | Documented | Verified | `/kham-pha-doi`, `/kham-pha-doi-khach`, `/chi-tiet-doi`, `/tim-nguoi-gap-sos` | [vd-03-public-teams-sos.md](./domains/venue-discovery/vd-03-public-teams-sos.md) |

## 3. Vận hành chủ sân (`venue-owner`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| VO-01 | Hồ sơ đối tác & onboarding chủ sân | Chủ sân | Partially Implemented | Documented | Verified | `/doi-tac/thong-tin-chu-san`, `/doi-tac/tong-quan`, `GET/PATCH /courts/owner-profile` | [vo-01-owner-profile-onboarding.md](./domains/venue-owner/vo-01-owner-profile-onboarding.md) |
| VO-02 | Quản lý cụm sân, ảnh, vị trí & trạng thái | Chủ sân | Implemented | Documented | Verified | `/doi-tac/them-san`, `/doi-tac/thong-tin-cum-san`, `/courts/venues*` | [vo-02-venue-management.md](./domains/venue-owner/vo-02-venue-management.md) |
| VO-03 | Quản lý sân con, định dạng & bảng giá | Chủ sân | Implemented | Documented | Verified | `/doi-tac/san-bang-gia`, `/courts`, `/courts/:courtId/pricing` | [vo-03-courts-formats-pricing.md](./domains/venue-owner/vo-03-courts-formats-pricing.md) |
| VO-04 | Lịch tuần & sinh khung giờ tự động | Chủ sân | Implemented | Documented | Verified | `/doi-tac/lich-trong-bao-tri`, `/courts/:courtId/schedule`, `/slots/auto-week`, cron | [vo-04-schedule-auto-slots.md](./domains/venue-owner/vo-04-schedule-auto-slots.md) |
| VO-05 | Khung giờ thủ công, khóa/mở khóa & bảo trì | Chủ sân | Implemented | Documented | Verified | `/doi-tac/lich-trong-bao-tri`, `/courts/:courtId/slots/*` | [vo-05-manual-slots-locks.md](./domains/venue-owner/vo-05-manual-slots-locks.md) |
| VO-06 | Quản lý lượt đặt sân của khách | Chủ sân | Implemented | Documented | Verified | `/doi-tac/quan-ly-luot-dat`, `/doi-tac/chi-tiet-luot-dat`, `/bookings` | [vo-06-owner-bookings.md](./domains/venue-owner/vo-06-owner-bookings.md) |

## 4. Trận đấu, đội & cộng tác (`matches-teams`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MT-01 | Tạo trận/đội 4 bước & cọc mở trận | Người chơi | Implemented | Documented | Verified | `/tao-doi-1-thong-tin-doi` → `/tao-doi-4-xac-nhan`, `POST /matches` | [mt-01-match-creation.md](./domains/matches-teams/mt-01-match-creation.md) |
| MT-02 | Khám phá trận, tham gia giữ chỗ & danh sách chờ | Người chơi | Implemented | Documented | Verified | `/tim-nguoi-gap-sos`/khám phá đội, `GET /matches`, `POST /:id/join`, waitlist | [mt-02-match-discovery-join-waitlist.md](./domains/matches-teams/mt-02-match-discovery-join-waitlist.md) |
| MT-03 | Quản lý đội trưởng & điểm danh QR | Đội trưởng, Người chơi | Implemented | Documented | Verified | `/nguoi-choi/quan-ly-doi`, `/nguoi-choi/ma-qr-diem-danh`, `/diem-danh-qr` | [mt-03-captain-management-qr-checkin.md](./domains/matches-teams/mt-03-captain-management-qr-checkin.md) |
| MT-04 | Rút lui, hủy trận & hoàn tiền | Đội trưởng, Người chơi | Implemented | Documented | Verified | `/nguoi-choi/danh-sach-cho-rut-lui`, `/trang-thai-hoan-tien`, `/matches/:id/withdraw`, `/cancel`, `/refunds` | [mt-04-withdraw-cancel-refund.md](./domains/matches-teams/mt-04-withdraw-cancel-refund.md) |
| MT-05 | Chat nhóm đội | Người chơi (thành viên đội) | Implemented | Documented | Verified | `/nguoi-choi/nhom-chat-doi`, `/players/teams/:id/messages` | [mt-05-team-chat.md](./domains/matches-teams/mt-05-team-chat.md) |
| MT-06 | SOS tìm người chơi gấp | Người chơi | Implemented | Documented | Verified | `/nguoi-choi/dang-tim-nguoi-gap-sos`, `/tim-nguoi-gap-sos`, `/players/sos` | [mt-06-urgent-sos.md](./domains/matches-teams/mt-06-urgent-sos.md) |

## 5. Ví & Thanh toán (`wallet-payments`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| WP-01 | Ví cá nhân & lịch sử giao dịch | Mọi vai trò đã đăng nhập (ghi nợ hạn chế PLAYER) | Implemented | Documented | Verified | `/nguoi-choi/giao-dich-cua-toi`, `GET /wallets/me` | [wp-01-wallet-ledger.md](./domains/wallet-payments/wp-01-wallet-ledger.md) |
| WP-02 | Nạp ví PayOS, webhook & đối soát dự phòng | Người dùng, Quản trị viên | Implemented | Documented | Verified | `/nguoi-choi/giao-dich-cua-toi`, `/wallets/topups*`, `/payments/payos/webhook` | [wp-02-payos-topup.md](./domains/wallet-payments/wp-02-payos-topup.md) |
| WP-03 | Thanh toán trận, quyết toán & hoàn tiền | Người chơi, Đội trưởng, Quản trị viên | Implemented | Documented | Verified | `/thanh-toan`, `/trang-thai/thanh-toan-*`, `/matches/:id/*` | [wp-03-match-payments-refunds.md](./domains/wallet-payments/wp-03-match-payments-refunds.md) |

## 6. Doanh thu đối tác (`partner-revenue`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PR-01 | Kỳ đối soát & bảng kê nửa tháng | Chủ sân, Quản trị viên | Implemented | Documented | Verified | `/doi-tac/doanh-thu-doi-soat`, `/quan-tri/doi-soat-doanh-thu`, `GET /revenue/overview` | [pr-01-reconciliation-statements.md](./domains/partner-revenue/pr-01-reconciliation-statements.md) |
| PR-02 | Xác nhận, khiếu nại & xử lý bảng kê | Chủ sân, Quản trị viên | Implemented | Documented | Verified | `/doi-tac/doanh-thu-doi-soat`, `/quan-tri/doi-soat-doanh-thu`, `POST /revenue/statements/:id/*` | [pr-02-statement-confirmation-dispute.md](./domains/partner-revenue/pr-02-statement-confirmation-dispute.md) |

## 7. Uy tín & Cộng đồng (`trust-community`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TC-01 | Đánh giá sau trận, đánh giá công khai & kiểm duyệt | Người chơi, Quản trị viên | Implemented | Documented | Verified | `/nguoi-choi/danh-gia-nguoi-choi`, `/quan-tri/danh-gia`, `/reviews*` | [tc-01-reviews-moderation.md](./domains/trust-community/tc-01-reviews-moderation.md) |
| TC-02 | Điểm uy tín, sự kiện & khiếu nại | Người chơi, Quản trị viên | Implemented | Documented | Verified | `/nguoi-choi/trust-score`, `/quan-tri/trust-score`, `/reputation/*` | [tc-02-reputation-appeals.md](./domains/trust-community/tc-02-reputation-appeals.md) |
| TC-03 | Báo cáo vi phạm & xử lý | Người chơi, Quản trị viên | Implemented | Documented | Verified | `/nguoi-choi/bao-cao-vi-pham`, `/quan-tri/bao-cao-vi-pham`, `/reports` | [tc-03-violation-reports.md](./domains/trust-community/tc-03-violation-reports.md) |

## 8. Thông báo & Nền tảng (`notifications-platform`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NP-01 | Trung tâm thông báo & đẩy FCM | Mọi người dùng đã đăng nhập | Implemented | Documented | Verified | `/nguoi-choi/trung-tam-thong-bao`, `/notifications*` | [np-01-notification-center-fcm.md](./domains/notifications-platform/np-01-notification-center-fcm.md) |
| NP-02 | Cấu hình nền tảng, môn thể thao, bảo trì & thông tin công khai | Quản trị viên, Khách, Chủ sân | Implemented | Documented | Verified | `/quan-tri/cai-dat-he-thong`, `/quan-tri/mon-the-thao`, banner/footer toàn cục | [np-02-platform-settings-maintenance.md](./domains/notifications-platform/np-02-platform-settings-maintenance.md) |
| NP-03 | Gửi thông báo hàng loạt (broadcast) | Quản trị viên | Implemented | Documented | Verified | `/quan-tri/thong-bao`, `POST /admin/notifications/broadcast` | [np-03-admin-broadcast.md](./domains/notifications-platform/np-03-admin-broadcast.md) |

## 9. Quản trị hệ thống (`administration`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AD-01 | Tổng quan, kiểm soát người chơi & đội | Quản trị viên | Implemented | Documented | Verified | `/quan-tri/tong-quan`, `/quan-tri/nguoi-choi`, `/quan-tri/doi`, `/admin/overview`, `/players*`, `/teams*` | [ad-01-admin-overview-players-teams.md](./domains/administration/ad-01-admin-overview-players-teams.md) |
| AD-02 | Giao dịch, hoàn tiền & đối soát hoàn tiền | Quản trị viên | Implemented | Documented | Verified | `/quan-tri/giao-dich-hoan-tien`, `/quan-tri/chi-tiet-hoan-tien`, `/admin/transactions*`, `/refunds/:id/reconcile` | [ad-02-transactions-refund-reconciliation.md](./domains/administration/ad-02-transactions-refund-reconciliation.md) |
| AD-03 | Duyệt, đình chỉ & khôi phục cụm sân | Quản trị viên | Implemented | Documented | Verified | `/quan-tri/duyet-doi-tac`, `/quan-tri/san-doi-tac`, `/admin/venues*` | [ad-03-venue-moderation.md](./domains/administration/ad-03-venue-moderation.md) |
| AD-04 | Nhật ký kiểm toán quản trị | Quản trị viên | Implemented | Documented | Verified | `/quan-tri/nhat-ky-quan-tri`, `GET /admin/audit-log` | [ad-04-admin-audit-log.md](./domains/administration/ad-04-admin-audit-log.md) |

## 10. Vận hành & Tích hợp (`operations-integrations`)

| ID | Tính năng | Người dùng chính | Implementation | Documentation | Verification | Lối vào chính | Tài liệu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OI-01 | Health, lớp bảo vệ nền tảng & tác vụ cron | DevOps, Hệ thống | Implemented | Documented | Verified | `/health`, `/health/ready`, middleware, Worker cron | [oi-01-platform-runtime-guards-cron.md](./domains/operations-integrations/oi-01-platform-runtime-guards-cron.md) |
| OI-02 | Dữ liệu, migration & seed | Kỹ thuật, DevOps | Implemented | Documented | Verified | `npm run db:migrate`, `db:seed*`, schema 32 bảng | [oi-02-database-migrations-seeds.md](./domains/operations-integrations/oi-02-database-migrations-seeds.md) |
| OI-03 | Tích hợp bên ngoài & CI/CD triển khai | Kỹ thuật, DevOps | Implemented | Documented | Partially Verified | PayOS, FCM, Cloudinary, Nominatim/OSM, GitHub Actions, Cloudflare/Vercel | [oi-03-external-integrations-cicd.md](./domains/operations-integrations/oi-03-external-integrations-cicd.md) |

## 11. Tổng hợp nhanh theo trạng thái

| Trạng thái Implementation | Số tính năng | Danh sách |
| --- | ---: | --- |
| Implemented | 33 | Tất cả trừ 3 tính năng dưới đây |
| Partially Implemented | 3 | ACC-02, VD-02, VO-01 |
| In Progress / Planned / Deprecated / Unknown | 0 | — |

- **Documentation**: 36 `Documented`; 0 `Reviewed`.
- **Verification**: 35 `Verified`; 1 `Partially Verified` (OI-03 — phụ thuộc dịch vụ ngoài/CI-CD live); các tuyên bố riêng lẻ còn `[NOT VERIFIED]`/`[UNKNOWN]` được ghi trong từng tài liệu và audit.
