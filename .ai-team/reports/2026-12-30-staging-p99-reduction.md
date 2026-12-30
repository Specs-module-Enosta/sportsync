# Giảm P99 staging: PBKDF2, cache maintenance, cron và minify

- Nhánh: `perf/staging-p99-reduction` từ `staging`; PR #19 đã merge vào `staging` (merge commit `a5de5f6`, commit thay đổi `eaf27ea`).
- Triển khai staging thành công bằng CI/CD (`Deploy backend Worker (staging)` + smoke test `/health/ready`), version Worker mới: `6bf771bc-e837-472f-b4da-fcd719f0ae1f`.

## Nguyên nhân và thay đổi

- **CPU cao trên đăng nhập/đăng ký/đổi mật khẩu:** `bcryptjs` pure JS với `BCRYPT_COST = 12` tốn ~620–750 ms CPU mỗi lần hash/compare (đo local Node) và là nguồn chính của nhóm CPU 300–650 ms và 503 `Exceeded CPU limit` ~1.89 s trên Analytics. Thay hash mới và seed bằng WebCrypto PBKDF2-SHA256 100.000 vòng; vẫn xác minh được hash bcrypt cũ bằng lazy-import `bcryptjs`; đăng nhập thành công tự nâng cấp hash cũ sang PBKDF2 mà không tăng `authVersion` (không làm mất session hiện có).
- **Maintenance middleware:** trước đây mở Pool/query `platform_settings` mỗi request không exempt. Nay cache isolate 30 giây, lấy dữ liệu bằng Neon HTTP stateless; cache bị xóa khi admin `APPLY` settings hoặc kích hoạt maintenance.
- **Cron phòng trận:** `processDueRooms` trước đây lấy toàn bộ phòng `DRAFT`/`OPEN`/`PENDING_SETTLEMENT` có deposit rồi mở transaction xử lý từng phòng. Nay chỉ chọn phòng thực sự đến hạn (hold hết hạn, DRAFT quá cutoff/host hết hạn, OPEN quá cutoff hoặc đến hạn nhắc sân 30/10 phút, PENDING_SETTLEMENT quá hạn). `closeDue` kiểm tra nhanh bằng một truy vấn Neon HTTP trước, chỉ mở Pool khi có phòng đến hạn.
- **FCM:** `dispatchPendingNotifications` gộp toàn bộ các thao tác vào một `withDb`/Pool thay vì mở Pool cho từng bước/thiết bị.
- **Bundle staging:** bật `minify: true`, `keep_names: false` riêng cho env `staging` trong `wrangler.jsonc`. Bundle giảm từ 1739.91 KiB / gzip 325.46 KiB xuống 967.66 KiB / gzip 238.94 KiB.

## Kiểm tra đã chạy

- `npm run lint` (`tsc --noEmit`): đạt.
- `npm test`: 200 test, 197 pass, 3 skip (test migration cần `TEST_DATABASE_URL` riêng), 0 fail.
- `npx wrangler deploy --dry-run --env staging`: đạt, 967.66 KiB / gzip 238.94 KiB.
- SQL điều kiện phòng đến hạn được chạy thực tế trên PostgreSQL 18 disposable (Docker) với 15 kịch bản phòng/participant/booking/notification: trả đúng 7 phòng cần xử lý, không trả các phòng chưa đến hạn, phòng deposit 0 hoặc đã CONFIRMED. Statement do Drizzle sinh cho `processDueRooms` có 8 tham số chuỗi hợp lệ.
- CI PR #19 (`Backend CI: lint, test, migrate, worker dry-run`) đạt; deploy staging chạy migration, seed, deploy Worker và smoke test `/health/ready` đạt.
- Smoke test staging sau deploy: `/health/ready` 200; `/public/settings` 200 (maintenanceActive=false); `/matches` và `/wallets/me` không session trả 401; đăng nhập seed `player@sportsync.dev` trả 200 và `/users/me` 200; đăng ký tài khoản smoke trả 201; đổi mật khẩu trả 200; đăng nhập bằng mật khẩu cũ trả 401, mật khẩu mới trả 200.

## Số liệu P99 trước/sau

- **Baseline 24h trước thay đổi (dashboard/Analytics):** Invocations 3.93k, Error rate 1.6%, Request duration P99 1.41 s, CPU P99 396 ms, Wall P99 2.24 s, Startup P99 200 ms. Analytics 24h truy vấn lúc ~06:52 UTC: fetch 200 CPU P99 452 ms, duration P99 1.57 s, wall P99 1.71 s; cron CPU P99 28.9 ms, wall P99 4.05 s; nhóm 503 có 66 lượt, CPU P99 1.894 s.
- **Version mới `6bf771bc...`, cửa sổ 06:49–06:59 UTC (~10 phút sau deploy, gồm cả request smoke test):**
  - Fetch có 48 lượt (200: 44, 201: 1, 401: 3), không có 500/503; tất cả status `success`.
  - Fetch 200: CPU P50 16.2 ms, P99 107.7 ms, max 107.7 ms (một lượt ~100 ms, khớp chi phí PBKDF2 khi đăng nhập; các lượt còn lại ≤60 ms, đa số 10–20 ms); Wall P50 518 ms, P99 782 ms; Request duration P50 476 ms, P99 739 ms; Startup P99 173 ms (chỉ cold start đầu tiên, phần lớn request ấm có startup 0).
  - Cron: 9 lượt, tất cả `success`; CPU P50 3.1 ms, P99 5.4 ms; Wall P50 583 ms, P99 768 ms; Startup P99 119 ms (trước đó 61.7–68.2 ms).
- **Caveat:** cửa sổ sau deploy còn ngắn, mẫu fetch chỉ 48 lượt và có các request smoke test của tôi; cửa sổ 3 giờ gần nhất vẫn bị chi phối bởi các version cũ (fetch 200 CPU P99 464 ms, duration P99 1.54 s; cron wall P99 4.33 s), nên chưa thể kết luận mức giảm P99 24 giờ trên dashboard; P99 24h sẽ còn bị kéo bởi các version cũ đến khi chúng hết hạn khỏi cửa sổ. Chưa xác định được URL của 161 phản hồi 500 lịch sử (không có log theo invocation); version mới chưa ghi nhận 500/503. Không giảm thêm vòng PBKDF2 vì 100.000 vòng đã là mức tối thiểu đã chọn cho tương thích và an toàn mật khẩu; phần startup còn lại chủ yếu do Zod/Drizzle trong bundle, chưa refactor lazy-load route.
- Không thay đổi production, không sửa migration đã áp dụng, không xóa dữ liệu.
