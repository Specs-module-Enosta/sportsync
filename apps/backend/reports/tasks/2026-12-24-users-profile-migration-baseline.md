# Báo cáo task backend — Baseline migration cho hồ sơ người dùng

## Yêu cầu và kết quả

Tạo migration còn thiếu cho `users.display_name`, `users.bio`, `users.ready_to_play` trong chuỗi journal chính mà không áp dụng lên DB. Người dùng xác nhận tiếp tục trên nhánh `feat/venue-owner-approval` hiện có dù backend đang chứa thay đổi chưa commit của đợt 1–3.

Drizzle generate offline từ schema + snapshot 0006 sinh `0007_users_profile_baseline.sql`, `meta/0007_snapshot.json` và entry idx 7 trong `meta/_journal.json`. Chỉnh SQL thêm `IF NOT EXISTS` cho ba cột để DB đã áp dụng orphan `0004_loose_titania.sql` không lỗi cột trùng. Giữ nguyên định nghĩa schema: `display_name varchar(80) DEFAULT '' NOT NULL`, `bio text DEFAULT '' NOT NULL`, `ready_to_play boolean DEFAULT false NOT NULL`. Không thay đổi orphan file, schema, các migration cũ, hoặc dữ liệu thật.

## Nhánh và commit

- Repository: `Sportsync-backend`.
- Nhánh hiện tại: `feat/venue-owner-approval`, base local `develop`; giữ nhánh và thay đổi chưa commit theo xác nhận người dùng. Không tạo nhánh/commit, không push/merge/deploy/migrate.
- Không mở `.env` hay credentials; cấu hình tạm để generate không gọi `process.loadEnvFile` và không khai báo `dbCredentials`, đã được xóa.

## Tệp thay đổi

- `src/db/migrations/0007_users_profile_baseline.sql` (mới).
- `src/db/migrations/meta/0007_snapshot.json` (mới).
- `src/db/migrations/meta/_journal.json` (entry idx 7).
- `test/users-profile-baseline-migration.test.mjs` (mới: SQL chính xác 3 lệnh idempotent, chuỗi journal/snapshot, chỉ 3 cột mới so với 0006, khớp schema).
- `README.md` (lưu ý tiền kiểm lịch sử migrations + kiểu/default/constraint cột).
- `reports/tasks/2026-12-24-users-profile-migration-baseline.md` (báo cáo này).

## Kiểm tra

- Offline `npx drizzle-kit generate --config=drizzle.generate-profile-baseline.config.ts --name=users_profile_baseline`: tạo đúng 0007; cấu hình tạm đã xóa.
- `npm run lint` (`tsc --noEmit`): đạt.
- `npm test` (build rồi test): đạt **76/76** (trước task 75/75).
- `npm run build`: đạt.
- `git diff --check`: không lỗi khoảng trắng; có cảnh báo LF/CRLF Git trên Windows.
- Không chạy Worker dry-run vì không đổi runtime; **không chạy migration/không kết nối DB**.

## Giới hạn và việc tiếp theo

- `ADD COLUMN IF NOT EXISTS` chỉ tránh lỗi cột trùng, không xác minh hay sửa định nghĩa cột sai trên DB đã có. Trước khi chạy, xác nhận DB kiểm thử đích, lịch sử `drizzle.__drizzle_migrations`, kiểu/default/constraint của ba cột và tình trạng migration 0005/0006. Hash lịch sử một DB phát triển từng phân kỳ theo báo cáo cũ; không giả định DB khác có cùng lịch sử.
- Migration 0005/0006/0007 trong chuỗi công việc hiện tại vẫn chưa được áp dụng vào DB được xác nhận; chưa có E2E/DB thật.
- Không có test chạy SQL migration thực sự; test mới chỉ xác minh tĩnh SQL/snapshot/journal/schema. CI có PostgreSQL disposable khi chạy PR/push, nhưng task không commit/push.
- Báo cáo workspace: `D:\Sportsync\reports\tasks\2026-12-24-users-profile-migration-baseline.md`.
