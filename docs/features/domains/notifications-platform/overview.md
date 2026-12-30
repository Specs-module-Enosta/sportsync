# Tổng quan miền: Thông báo & Nền tảng (`notifications-platform`)

## 1. Phạm vi

Trung tâm thông báo trong ứng dụng và push FCM, cấu hình nền tảng (tên hệ thống, hỗ trợ, chính sách hủy, timeout thanh toán, bảo trì, cấu hình môn thể thao), và công cụ gửi thông báo hàng loạt của quản trị viên. Đây là miền cung cấp cấu hình & kênh liên lạc dùng chung cho toàn hệ thống.

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| NP-01 | Trung tâm thông báo & đẩy FCM | Implemented | [np-01-notification-center-fcm.md](./np-01-notification-center-fcm.md) |
| NP-02 | Cấu hình nền tảng, môn thể thao, bảo trì & thông tin công khai | Implemented | [np-02-platform-settings-maintenance.md](./np-02-platform-settings-maintenance.md) |
| NP-03 | Gửi thông báo hàng loạt (broadcast) | Implemented | [np-03-admin-broadcast.md](./np-03-admin-broadcast.md) |

## 3. Vai trò & điểm vào

- **Mọi người dùng đã đăng nhập**: `/nguoi-choi/trung-tam-thong-bao` là giao diện trung tâm; gọi `GET /notifications`, `/unread-count`, `POST /read-all`, `PATCH /:id/read`; đăng ký/hủy token FCM qua `/notifications/tokens*`.
- **Khách & mọi người**: `GET /public/settings` cung cấp thông tin cho banner bảo trì, footer, tiêu đề trang; `GET /public/sports` cung cấp cấu hình 3 môn đang bật.
- **Quản trị viên**: `/quan-tri/cai-dat-he-thong`, `/quan-tri/mon-the-thao`, `/quan-tri/thong-bao`; API `/admin/settings*`, `/admin/sports*`, `/admin/notifications/broadcast`.

## 4. Quy tắc chung & tích hợp

- Thông báo lưu bảng `notifications` (category, type, title, body, targetUrl, entity, dedupeKey...). `createNotification` chống trùng theo `dedupeKey`; nhiều nơi đã bản địa hóa tiếng Việt, một số tiêu đề gốc tiếng Anh được `localizeNotificationContent` chuyển khi đẩy FCM.
- FCM dùng Firebase HTTP v1, ký JWT từ service account (`FIREBASE_*`); thiếu cấu hình → cảnh báo, thông báo vẫn nằm trong app. Token thiết bị lưu `fcm_device_tokens`, hỗ trợ đăng ký/hủy theo token.
- Push được kích hoạt theo 2 cách: cron Worker mỗi phút (`* * * * *`) và dispatch bất đồng bộ sau một số request (đặt sân, tạo sân, ...). Node server không có cron.
- Cấu hình nền tảng có cơ chế **draft/apply**: lưu nháp (`SAVE_DRAFT`), áp dụng (`APPLY`) yêu cầu ghi chú, kiểm tra cặp thời gian bảo trì + message, xóa draft; có API bật bảo trì nhanh. Bảo trì chỉ chặn khi `maintenanceActive = true` **và** thời điểm hiện tại nằm trong khoảng `[start, end]`; middleware miễn trừ `/health`, `/public/settings`, `/admin`, `/users/signIn`, `/users/signOut`, `/users/me`, `/payments/payos/webhook`.
- Cấu hình môn (`defaultDepositAmount`, `holdMinutes`, `cutoffMinutes`, `settlementTimeoutMinutes`) ảnh hưởng trực tiếp match creation/join/cutoff/settlement.
- Broadcast chỉ gửi cho user đang hoạt động (`ACTIVE`/`Active`) theo nhóm `ALL`/`PLAYER`/`VENUE_OWNER`/`ADMIN`, tạo một notification `ADMIN_BROADCAST` mỗi người, ghi audit, không có giới hạn batch rõ ràng.

## 5. Phụ thuộc & khoảng trống

- Bảng: `notifications`, `fcm_device_tokens`, `platform_settings`, `sports`.
- Frontend: `apps/frontend/src/lib/notifications-api.ts`, `firebase.ts`, `public-settings-api.ts`, `public-sports-api.ts`, `apps/frontend/public/firebase-messaging-sw.js`.
- Hạn chế: không có UI lịch sử broadcast; `GET /public/settings` phụ thuộc DB (lỗi DB → 503); không có realtime notification; broadcast có thể tạo rất nhiều bản ghi trong một request; Node runtime không dispatch push định kỳ nếu không gọi endpoint.

## 6. Tài liệu liên quan

- [Thông báo & FCM](../../../notifications.md)
- [Tích hợp bên ngoài](../../../technical/06-tich-hop-ben-ngoai.md)
- [Triển khai & CI/CD](../../../technical/07-trien-khai-van-hanh-ci-cd.md)
