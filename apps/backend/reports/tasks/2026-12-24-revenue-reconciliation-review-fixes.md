# Báo cáo task backend — Sửa finding review đợt 3 doanh thu & đối soát

## Yêu cầu và kết quả

Xử lý các finding backend từ review độc lập `D:\Sportsync\reports\reviews\2026-12-24-revenue-reconciliation-review.md` cho task `2026-12-24-revenue-reconciliation`:

- **Finding 2 (Low) — dữ liệu resolution cũ:** `confirmStatement` và `disputeStatement` (`src/modules/revenue/revenue.repository.ts`) xóa `resolution`, `resolutionNote`, `resolvedAt`, `resolvedByUserId` khi chủ sân xác nhận hoặc báo sai lệch lại sau lần vận hành trả về. Không thay đổi các cột snapshot tiền, trạng thái hợp lệ hay khóa `FOR UPDATE`.
- **Finding 4 (Low) — status thiếu note `RETURN`:** thêm helper `badRequest` và đổi guard trong `resolveStatement` từ `conflict(...)` (409) sang `badRequest(...)` (400) khi `action = "RETURN"` không có note; controller vẫn validate Zod trả 400. Cập nhật test repository mong đợi 400.
- **Finding 5 (Low) — mô tả migration trong báo cáo:** sửa mô tả migration `0006_revenue_reconciliation.sql` cho đúng 3 FK (`venue_id → venues(id)`, `partner_action_by_user_id → users(id)`, `resolved_by_user_id → users(id)`), 1 unique index `reconciliation_statements_venue_period_unique (venue_id, period_key)` và 1 index thường `reconciliation_statements_status_idx (status)`.
- Cập nhật `README.md` và `docs/match-payment.md`: ghi rõ chủ sân xử lý lại sẽ xóa resolution cũ; `RETURN` thiếu note trả 400.

## Nhánh và commit

- Repository: `Sportsync-backend`
- Nhánh: `feat/venue-owner-approval`; tiếp nối cùng chuỗi thay đổi đợt 1 + 2 + 3 đang chưa commit (base local `develop`), không tạo nhánh mới.
- Không commit, push, merge, deploy hay chạy migration; không đọc/sửa `.env`/credentials.

## Tệp thay đổi

- `src/modules/revenue/revenue.repository.ts`
- `test/revenue-reconciliation.test.mjs`
- `README.md`
- `docs/match-payment.md`
- `reports/tasks/2026-12-24-revenue-reconciliation.md` (sửa mô tả migration 0006, bổ sung ghi chú hành vi và mục cập nhật sau review)
- `reports/tasks/2026-12-24-revenue-reconciliation-review-fixes.md` (mới)

## Kiểm tra

- `npm run lint` (`tsc --noEmit`): đạt.
- `npm test` (build rồi `node --test test/*.test.mjs`): đạt **75/75** test, gồm 16 test đối soát doanh thu; test confirm/dispute có thêm assertion kiểm tra 4 trường resolution bị xóa về `null`, test `RETURN` thiếu note ở repository mong đợi 400.
- `npx wrangler deploy --dry-run --env staging`: đạt (chỉ đóng gói thử, không triển khai).
- `git diff --check`: không phát hiện lỗi khoảng trắng (chỉ cảnh báo LF/CRLF của Git trên Windows).
- Test backend vẫn dùng mock repository/Drizzle dialect và kiểm tra 401 ở Node + Worker; không kết nối database thật.

## Giới hạn và việc tiếp theo

- Chưa chạy migration `0005_guest_booking_details.sql` và `0006_revenue_reconciliation.sql` lên database nào; cần xác nhận database kiểm thử trước khi chạy `npm run db:migrate`.
- Chưa có E2E/DB thật cho luồng `RETURN` → chủ sân xác nhận/báo sai lệch lại; hành vi xóa resolution mới được kiểm chứng bằng unit test mock.
- Chưa có HTTP route-level test cho 400/403/404/409/Origin của các route revenue (khoảng trống đã nêu trong review, ngoài phạm vi sửa finding).
- Tồn đọng baseline 3 cột `users.display_name`, `users.bio`, `users.ready_to_play` (file orphan `0004_loose_titania.sql` không nằm trong journal) vẫn cần xử lý riêng trước khi triển khai nếu DB đích chưa có.
- Review độc lập: `D:\Sportsync\reports\reviews\2026-12-24-revenue-reconciliation-review.md`.
- Báo cáo tổng đợt sửa: `D:\Sportsync\reports\tasks\2026-12-24-revenue-reconciliation-review-fixes.md`; báo cáo frontend: `D:\Sportsync\Sportsync-frontend\reports\tasks\2026-12-24-revenue-reconciliation-review-fixes.md`.
