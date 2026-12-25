# Báo cáo task backend — Doanh thu & đối soát theo kỳ nửa tháng (đợt 3 cổng đối tác)

## Yêu cầu và kết quả

Triển khai backend đợt 3 theo các quy tắc đã chốt: chỉ tính lượt đặt đội `MATCH` + `CONFIRMED`; kỳ nửa tháng theo giờ `Asia/Ho_Chi_Minh`; chỉ lập bảng kê cho kỳ đã kết thúc; phí dịch vụ 5% snapshot khi lập kỳ; chủ sân xác nhận hoặc báo sai lệch; admin chỉ xác nhận lại hoặc trả về; chưa ghi nhận thanh toán kỳ; thêm bảng/migration mới (file đã tạo, chưa chạy migrate).

Thay đổi chính:

- `src/db/schema/revenue.ts` (mới): bảng `reconciliation_statements` (id, venue_id, period_key, period_start/end, booking_count, court_revenue, service_fee_rate_bps, service_fee, reconciliation_amount, status, partner_note, partner_action_at/by_user_id, dispute_reason, disputed_at, resolution, resolution_note, resolved_at/by_user_id, created_at, updated_at); unique index `(venue_id, period_key)`; export ở `src/db/schema/index.ts`.
- `src/modules/revenue/revenue.policy.ts` (mới): `SERVICE_FEE_RATE_BPS = 500`, parse/period bounds theo `Asia/Ho_Chi_Minh`, `monthRange`, `statementCode` (`DS-MMYY-01` cho H1, `DS-MMYY-02` cho H2), `computeServiceFee` làm tròn VND, `currentVietnamMonth`, `periodKeyForVietnamInstant`.
- `src/modules/revenue/revenue.schema.ts` (mới): Zod strict cho query overview, confirm (`note?`), dispute (`reason` bắt buộc 1–500), admin list status, admin resolve (`action: CONFIRM | RETURN`, `note?`; `RETURN` bắt buộc note).
- `src/modules/revenue/revenue.repository.ts` (mới):
  - `aggregateVenueRevenue`: chỉ `bookingType = MATCH`, `status = CONFIRMED`, `courts.venue_id = venueId`, `court_slots.starts_at` trong tháng; nhóm H1/H2 bằng `EXTRACT(DAY FROM starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh') <= 15`; `SUM(total_price)` và `COUNT(*)` trả dạng text rồi kiểm tra số nguyên an toàn.
  - `insertStatementIfAbsent`: `ON CONFLICT (venue_id, period_key) DO NOTHING`, snapshot bất biến.
  - `confirmStatement` / `disputeStatement`: transaction, kiểm tra ownership, khóa dòng bằng `SELECT id ... FOR UPDATE`, chỉ cho `PENDING_PARTNER_CONFIRMATION`; 404 nếu thiếu/không sở hữu, 409 nếu sai trạng thái; dispute lưu lý do, xóa `partnerNote` cũ; cả confirm và dispute xóa các trường kết luận vận hành cũ (`resolution`, `resolutionNote`, `resolvedAt`, `resolvedByUserId`) để không còn dữ liệu `RETURNED` cũ sau khi chủ sân xử lý lại.
  - `resolveStatement`: khóa dòng, chỉ xử lý `DISPUTED`; `CONFIRM` → `CONFIRMED`/resolution `CONFIRMED`; `RETURN` (có note) → `PENDING_PARTNER_CONFIRMATION`/resolution `RETURNED`; không cập nhật các cột tiền snapshot; 404 nếu thiếu, 409 nếu sai trạng thái, 400 nếu thiếu note khi trả về (controller cũng trả 400 qua Zod schema).
  - `listAdminStatements`: join venues + users lấy tên/area/city cụm sân và email chủ sân; `DISPUTED` lên trước rồi `period_start` mới nhất; lọc theo status tùy chọn; tối đa 200 dòng.
- `src/modules/revenue/revenue.service.ts` (mới): `getRevenueOverview` kiểm tra role `VENUE_OWNER`, venue thuộc sở hữu (404 nếu không), trả đủ 2 nửa tháng `{ periodKey, code, periodStart, periodEnd, ended, statement }`; lazy tạo snapshot cho kỳ đã kết thúc còn thiếu nếu aggregate có `bookingCount > 0`; trả history tối đa 24 bảng kê mới nhất. Các thao tác partner/admin đều kiểm tra role trước khi chạm DB (403).
- `src/modules/revenue/revenue.controller.ts` + `revenue.routes.ts` (mới): route `/revenue` (requireAuth + `VENUE_OWNER` + trusted Origin) và `/admin/revenue` (requireAuth + `ADMIN` + trusted Origin); chuẩn hóa 400 cho query/body sai.
- `src/app.ts`: mount `/revenue` và `/admin/revenue`.
- Migration: `src/db/migrations/0006_revenue_reconciliation.sql` (mới; chỉ tạo bảng `reconciliation_statements`, 3 FK tới `venues(id)` / `users(id)` cho `venue_id`, `partner_action_by_user_id`, `resolved_by_user_id`, 1 unique index `reconciliation_statements_venue_period_unique (venue_id, period_key)` và 1 index thường `reconciliation_statements_status_idx (status)`), `meta/0006_snapshot.json` (mới), `meta/_journal.json` (idx 6, tag `0006_revenue_reconciliation`). **Chưa chạy `npm run db:migrate`.**
- Test: `test/revenue-reconciliation.test.mjs` (mới) gồm 16 test: policy kỳ/phí/mã (kể cả giao năm), schema request, aggregate SQL lọc đúng `MATCH` + `CONFIRMED` + timezone, từ chối tổng không an toàn/nhóm kỳ lạ, snapshot idempotent, confirm/dispute/resolve kèm kiểm tra khóa `FOR UPDATE`, xóa resolution cũ khi chủ sân xử lý lại, 404/409/403/400 (thiếu note `RETURN` ở repository trả 400), admin list join + filter, overview lazy snapshot/không ghi đè/kỳ không có lượt/404/403, và 401 cho toàn bộ endpoint ở Node + Worker.
- Tài liệu: cập nhật `README.md` và `docs/match-payment.md` mục revenue reconciliation + bảng API.

## Nhánh và commit

- Repository: `Sportsync-backend`
- Nhánh: `feat/venue-owner-approval`; đang chứa thay đổi đợt 1 + đợt 2 + đợt 3 chưa commit.
- Chưa commit, push, merge hay deploy; chưa chạy migration.
- Báo cáo đợt 1: `reports/tasks/2026-12-24-venue-owner-approval.md`
- Báo cáo đợt 2: `reports/tasks/2026-12-24-guest-booking.md`

## Tệp thay đổi (đợt 3)

- `README.md`
- `docs/match-payment.md`
- `src/app.ts`
- `src/db/schema/index.ts`
- `src/db/schema/revenue.ts` (mới)
- `src/db/migrations/0006_revenue_reconciliation.sql` (mới)
- `src/db/migrations/meta/0006_snapshot.json` (mới)
- `src/db/migrations/meta/_journal.json`
- `src/modules/revenue/revenue.policy.ts` (mới)
- `src/modules/revenue/revenue.schema.ts` (mới)
- `src/modules/revenue/revenue.repository.ts` (mới)
- `src/modules/revenue/revenue.service.ts` (mới)
- `src/modules/revenue/revenue.controller.ts` (mới)
- `src/modules/revenue/revenue.routes.ts` (mới)
- `test/revenue-reconciliation.test.mjs` (mới)

## Kiểm tra

- `npm run lint` (`tsc --noEmit`): đạt.
- `npm test` (build rồi `node --test test/*.test.mjs`): đạt **75/75** test, gồm 16 test mới của đợt 3.
- `npx wrangler deploy --dry-run --env staging`: đạt (chỉ đóng gói thử, không triển khai).
- Kiểm tra tĩnh migration 0006: `prevId` của snapshot 0006 khớp id snapshot 0005; journal idx 6 trỏ đúng tag `0006_revenue_reconciliation`; file SQL chỉ tạo bảng `reconciliation_statements` + FK + index; diff snapshot chỉ thêm bảng này.
- `git diff --check`: không có lỗi khoảng trắng (chỉ cảnh báo LF/CRLF của Git trên Windows).
- Test backend không kết nối database thật; dùng mock repository/Drizzle dialect và kiểm tra 401 ở Node + Worker.

## Giới hạn và việc tiếp theo

- **Chưa chạy migration** `0006_revenue_reconciliation.sql` (và `0005_guest_booking_details.sql`) lên database nào; cần database kiểm thử được xác nhận trước khi chạy `npm run db:migrate`.
- **Lưu ý baseline:** `0006_revenue_reconciliation.sql` cố ý không chứa 3 cột `users.display_name`, `users.bio`, `users.ready_to_play` (đang thiếu trong chuỗi migration baseline do file orphan `0004_loose_titania.sql` không nằm trong journal). Cần xử lý riêng nếu database đích chưa có các cột này.
- Chưa kiểm thử tích hợp thật với Neon (aggregate thực tế, unique conflict khi nhiều request đồng thời, khóa dòng `FOR UPDATE`) và chưa E2E qua trình duyệt cho frontend đợt 3.
- Chưa có API ghi nhận thanh toán kỳ và chưa có chức năng cho admin sửa số tiền snapshot (đúng phạm vi đã chốt).
- Không có dữ liệu bảng kê mẫu được seed; bảng kê chỉ hình thành khi chủ sân gọi overview cho kỳ đã kết thúc có lượt `MATCH` + `CONFIRMED`.

## Cập nhật sau review độc lập

Review độc lập: `D:\Sportsync\reports\reviews\2026-12-24-revenue-reconciliation-review.md`. Các finding backend đã được xử lý:

- Xóa `resolution`/`resolutionNote`/`resolvedAt`/`resolvedByUserId` khi chủ sân xác nhận hoặc báo sai lệch lại sau lần vận hành trả về (Finding 2).
- Guard thiếu note khi `RETURN` ở `resolveStatement` đổi từ 409 sang 400 cho khớp hợp đồng HTTP và cập nhật test (Finding 4).
- Sửa mô tả migration `0006` trong báo cáo này cho đúng 3 FK và 2 index (Finding 5).
- Cập nhật `README.md` và `docs/match-payment.md` theo hành vi trên.

Báo cáo chi tiết đợt sửa: `D:\Sportsync\Sportsync-backend\reports\tasks\2026-12-24-revenue-reconciliation-review-fixes.md`.
