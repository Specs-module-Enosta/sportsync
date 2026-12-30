# Tổng quan miền: Vận hành & Tích hợp (`operations-integrations`)

## 1. Phạm vi

Các năng lực nền tảng giúp hệ thống chạy an toàn và liên tục: health check, CORS/trusted origin/bảo trì/xử lý lỗi, tác vụ cron (đóng phòng quá hạn, sinh khung giờ, đẩy thông báo), schema/migration/seed dữ liệu, tích hợp dịch vụ ngoài và pipeline CI/CD triển khai. Đây là miền "xương sống" mà mọi miền sản phẩm phụ thuộc.

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| OI-01 | Health, lớp bảo vệ nền tảng & tác vụ cron | Implemented | [oi-01-platform-runtime-guards-cron.md](./oi-01-platform-runtime-guards-cron.md) |
| OI-02 | Dữ liệu, migration & seed | Implemented | [oi-02-database-migrations-seeds.md](./oi-02-database-migrations-seeds.md) |
| OI-03 | Tích hợp bên ngoài & CI/CD triển khai | Implemented | [oi-03-external-integrations-cicd.md](./oi-03-external-integrations-cicd.md) |

## 3. Thành phần chính

- **Runtime**: một Hono app (`apps/backend/src/app.ts`) chạy trên Cloudflare Worker (`src/worker.ts` → `dist/worker.js`, dùng `@neondatabase/serverless`) và Node server (`src/server.ts` → `dist/server.js`, `@hono/node-server`, cổng mặc định 3000). Worker có `scheduled` handler với cron `* * * * *` và `10 17 * * *`; Node không có scheduler.
- **Bảo vệ**: CORS một origin (`CORS_ALLOWED_ORIGIN`), `requireTrustedOrigin` cho mutation, `maintenanceMiddleware` toàn cục, `errorHandler` trả JSON `{ error }` (không lộ stack).
- **Dữ liệu**: 32 bảng Drizzle trong 13 file schema; baseline + migration phân thư mục; script đồng bộ baseline (`sync-baseline-migrations.mjs`); seed 4 phần (accounts, sports, settings, venues).
- **Tích hợp ngoài**: Neon PostgreSQL, PayOS, Firebase Cloud Messaging, Cloudinary, Nominatim/OSM, GitHub Actions (CI/CD backend + dispatch sang repo deploy), Cloudflare Workers/Wrangler, Vercel (frontend), GHCR.
- **Kiểm thử**: 24 file test backend chạy bằng `node --test` sau khi build; frontend không có test runner (`npm run lint`, `typecheck`, `build`).

## 4. Điểm cần lưu ý vận hành

- CI/CD deploy backend staging/production có chạy `db:seed` (theo tài liệu kỹ thuật 07/08), seed accounts đặt lại mật khẩu 3 tài khoản demo & ví player 10 triệu — rủi ro production đã được ghi nhận trong tài liệu và audit.
- Script kiểm tra SQL phá hoại trong CI chỉ quét `*.sql` cấp cao nhất, bỏ qua migration trong thư mục con (`player/`, `venue/`, `system/`).
- Một số biến môi trường/khoá chỉ có trên Cloudflare/GitHub Secrets; không đọc `.env`. Trạng thái cấu hình thật của PayOS webhook/FCM/Cloudinary/Nominatim trên môi trường live `[NOT VERIFIED]`.
- Không có centralized logging/monitoring/alerting ngoài log Worker/Cloudflare và console; không có rate limit ở ứng dụng (cần Cloudflare WAF/Rules).

## 5. Tài liệu liên quan

- [Tổng quan hệ thống](../../../technical/01-tong-quan-he-thong.md)
- [Kiến trúc codebase](../../../technical/02-kien-truc-codebase.md)
- [Tích hợp bên ngoài](../../../technical/06-tich-hop-ben-ngoai.md)
- [Triển khai, vận hành & CI/CD](../../../technical/07-trien-khai-van-hanh-ci-cd.md)
- [Kiểm thử, chất lượng & rủi ro](../../../technical/08-kiem-thu-chat-luong-va-rui-ro.md)
