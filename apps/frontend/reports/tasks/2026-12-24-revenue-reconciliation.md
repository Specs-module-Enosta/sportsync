# Báo cáo task frontend — Doanh thu & đối soát theo kỳ nửa tháng (đợt 3 cổng đối tác)

## Yêu cầu và kết quả

Triển khai frontend đợt 3 theo giao diện hiện có và các quy tắc đã chốt: nguồn doanh thu chỉ gồm đặt đội `MATCH` + `CONFIRMED`; kỳ nửa tháng theo giờ Việt Nam; chỉ lập bảng kê cho kỳ đã kết thúc; phí dịch vụ 5% snapshot khi lập kỳ; chủ sân xác nhận hoặc báo sai lệch có lý do; admin xác nhận lại hoặc trả về chủ sân, không sửa số tiền; chưa ghi nhận thanh toán kỳ.

Thay đổi chính:

- `src/lib/revenue-api.ts` (mới):
  - Types `StatementStatus`, `StatementResolution`, `ReconciliationVenue`, `ReconciliationStatement`, `RevenuePeriod`, `RevenueOverview`, `AdminRevenueStatement`.
  - Hàm gọi API thật (cookie `credentials: include`, đọc thông báo lỗi `{ error }` từ backend): `getRevenueOverview(venueId, month)`, `confirmRevenueStatement(id, note?)`, `disputeRevenueStatement(id, reason)`, `getAdminRevenueStatements(status?)`, `resolveAdminRevenueStatement(id, action, note?)`.
  - Kiểm tra dữ liệu phản hồi trước khi dùng (UUID, periodKey/tháng, số tiền nguyên không âm, ngày ISO, trạng thái hợp lệ...) để không hiển thị dữ liệu sai.
  - Helper hiển thị: `statementStatusLabel`, `statementResolutionLabel`, `formatMonthLabel`, `periodRangeLabel`, `formatServiceFeeRate`, `currentVietnamMonth`.
- `src/pages/partner/PartnerRevenueReconciliation.tsx`: viết lại từ mockup sang API thật, giữ bố cục/header hiện có:
  - Chọn cụm sân từ `getOwnerVenues()` (`GET /courts/venues`), chọn tháng bằng ô month (mặc định tháng hiện tại theo `Asia/Ho_Chi_Minh`), không còn lọc theo từng sân hay dữ liệu mẫu “Cụm sân Hải Châu”; nút “+ Đặt sân hộ khách” giữ nguyên.
  - Gọi `getRevenueOverview` khi đổi cụm sân/tháng hoặc bấm thử lại; hiển thị tab cho cả 2 nửa tháng; kỳ chưa kết thúc chỉ báo chưa lập bảng kê; kỳ đã kết thúc không có lượt hợp lệ báo không lập bảng kê; kỳ có bảng kê hiển thị card tổng hợp (tiền sân đã hoàn thành, phí dịch vụ theo snapshot, giá trị đối soát, số lượt, mã bảng kê, tỷ lệ phí đã chốt) và card bảng kê.
  - Trạng thái `PENDING_PARTNER_CONFIRMATION`: form xác nhận (ghi chú tùy chọn, tối đa 500 ký tự) và form báo sai lệch (lý do bắt buộc, tối đa 500 ký tự, có đếm ký tự); hiển thị ghi chú trả về của vận hành nếu bảng kê từng bị trả về; gọi API thật và cập nhật ngay bảng kê + lịch sử từ phản hồi server.
  - Trạng thái `DISPUTED`: hiển thị lý do, thời điểm gửi và thông tin chờ vận hành rà soát.
  - Trạng thái `CONFIRMED`: nếu chủ sân xác nhận trực tiếp thì hiển thị ghi chú và “Chủ sân xác nhận lúc …”; nếu vận hành xác nhận lại sau khi chủ sân báo sai lệch thì hiển thị “Chủ sân báo sai lệch lúc …” kèm kết luận của vận hành, không gắn nhãn xác nhận cho thời điểm báo sai lệch; luôn nhắc “Chưa ghi nhận tiền đã về”; không còn câu “Dự kiến thanh toán ngày 20/12/2026” giả.
  - Lịch sử kỳ đối soát lấy từ `overview.history` (tối đa 24 bảng kê), có nút “Xem kỳ” để chuyển tháng/kỳ tương ứng; đủ trạng thái tải, rỗng (chưa có cụm sân/chưa có bảng kê), lỗi kèm thử lại, thông báo thành công.
  - Xử lý lỗi/validate phía client trước khi gửi (lý do trống/quá dài, ghi chú quá dài), chặn bấm lặp khi đang gửi.
- `src/pages/admin/AdminRevenueReconciliation.tsx` (mới):
  - Layout admin theo mẫu `AdminPartnerApproval`; sidebar có nhóm Vận hành/An toàn & kiểm duyệt/Hệ thống và mục “Đối soát doanh thu” đang chọn.
  - Gọi `getAdminRevenueStatements(status?)`, có bộ lọc trạng thái (Tất cả, Sai lệch chờ rà soát, Chờ chủ sân xác nhận, Đã xác nhận), trạng thái tải/rỗng/lỗi kèm thử lại/thành công; khi tải lỗi chỉ hiển thị thông báo lỗi, không hiển thị kèm thông báo “Chưa có bảng kê”.
  - Mỗi bảng kê hiển thị mã, trạng thái, kỳ nửa tháng, cụm sân (tên + area/city), email chủ sân, ID bản ghi, số lượt đặt đội đã xác nhận, tiền sân, phí dịch vụ theo tỷ lệ snapshot, giá trị đối soát, thời điểm lập snapshot (bất biến), ghi chú/thời điểm chủ sân xử lý, lý do sai lệch/thời điểm gửi (ghi “trước đó” nếu bảng kê đã xác nhận), kết quả xử lý của vận hành khi còn hiệu lực với trạng thái hiện tại.
  - Với bảng kê `DISPUTED`: nhập ghi chú xử lý (tối đa 500 ký tự; bắt buộc khi trả về), nút “Xác nhận lại bảng kê” (`CONFIRM`) và “Trả về chủ sân xác nhận lại” (`RETURN`); gọi `resolveAdminRevenueStatement`, cập nhật danh sách và thông báo kết quả; ghi rõ không sửa số tiền snapshot/không ghi nhận thanh toán.
  - Bảng kê trạng thái khác không có nút xử lý; hiển thị ghi chú phù hợp (`CONFIRMED` không ghi nhận thanh toán; `PENDING_PARTNER_CONFIRMATION` chờ chủ sân).
- `src/pages/admin/routes.ts`: thêm route `/quan-tri/doi-soat-doanh-thu` lazy-load `AdminRevenueReconciliation`.
- Thêm link “Đối soát doanh thu” vào sidebar toàn bộ trang admin: `AdminOverview`, `AdminPlayers`, `AdminTeams`, `AdminTransactionsAndRefunds`, `AdminPartnerVenues`, `AdminTrustScore`, `AdminReviews`, `AdminViolationReports`, `AdminRefundDetails`, `AdminSystemSettings` (sidebar inline), `AdminPartnerApproval` (`NAV_ITEMS`), `AdminNotifications` (mảng `navigation`).
- `src/pages/states/PartnerStatementConfirmed.tsx`, `PartnerStatementUnderReview.tsx`: bỏ ngày giả 17/12/2026 và 20/12/2026; đọc dữ liệu tùy chọn an toàn từ `useLocation().state` (mã bảng kê, số tiền/lý do/ghi chú/thời điểm) và hiển thị nội dung trung tính khi không có state; giữ nút quay lại trang doanh thu đối tác.
- `README.md`: bổ sung mục mô tả luồng đối soát doanh thu của đối tác và admin, các API sử dụng, nguyên tắc không ghi nhận thanh toán và lưu ý migration backend `0006_revenue_reconciliation.sql`.

## Nhánh và commit

- Repository: `Sportsync-frontend`
- Nhánh: `feat/venue-owner-approval`; nhánh này đang chứa cả thay đổi đợt 1 + đợt 2 + đợt 3 chưa commit.
- Chưa commit, push, merge hay deploy.
- Báo cáo đợt 1: `reports/tasks/2026-12-24-venue-owner-approval.md`
- Báo cáo đợt 2: `reports/tasks/2026-12-24-guest-booking.md`

## Tệp thay đổi (đợt 3)

- `README.md`
- `src/lib/revenue-api.ts` (mới)
- `src/pages/partner/PartnerRevenueReconciliation.tsx`
- `src/pages/admin/AdminRevenueReconciliation.tsx` (mới)
- `src/pages/admin/routes.ts`
- `src/pages/admin/AdminOverview.tsx`
- `src/pages/admin/AdminPlayers.tsx`
- `src/pages/admin/AdminTeams.tsx`
- `src/pages/admin/AdminTransactionsAndRefunds.tsx`
- `src/pages/admin/AdminPartnerVenues.tsx`
- `src/pages/admin/AdminPartnerApproval.tsx`
- `src/pages/admin/AdminTrustScore.tsx`
- `src/pages/admin/AdminReviews.tsx`
- `src/pages/admin/AdminViolationReports.tsx`
- `src/pages/admin/AdminRefundDetails.tsx`
- `src/pages/admin/AdminSystemSettings.tsx`
- `src/pages/admin/AdminNotifications.tsx`
- `src/pages/states/PartnerStatementConfirmed.tsx`
- `src/pages/states/PartnerStatementUnderReview.tsx`

## Kiểm tra

- `npm run lint` (ESLint): đạt (đã sửa lỗi `react-hooks/set-state-in-effect` bằng cách tính trạng thái tải từ khóa request đã hoàn tất thay vì gọi setState đồng bộ trong effect).
- `npm run typecheck` (`tsc --noEmit`): đạt.
- `npm run build` (Vite): đạt; build sinh chunk `PartnerRevenueReconciliation` và `AdminRevenueReconciliation`.
- `git diff --check`: không phát hiện lỗi khoảng trắng (chỉ cảnh báo LF/CRLF của Git trên Windows).
- Frontend không khai báo test runner trong `package.json`, nên không có bộ test frontend để chạy.

## Giới hạn và việc tiếp theo

- **Chưa kiểm thử E2E trên trình duyệt** với backend và Neon thật; cần database kiểm thử được xác nhận và áp dụng migration `0006_revenue_reconciliation.sql` (cùng `0005_guest_booking_details.sql` nếu chưa có) trước khi kiểm thử thực tế.
- Chưa kiểm chứng trên trình duyệt các ca: không có cụm sân, cụm sân `PENDING_REVIEW`, kỳ chưa kết thúc, kỳ không có lượt hợp lệ, xác nhận/báo sai lệch thành công, admin lọc trạng thái, trả về bắt buộc ghi chú, lỗi mạng/máy chủ và xung đột trạng thái 409.
- Chưa có màn hình ghi nhận thanh toán kỳ; xác nhận bảng kê không ghi nhận tiền đã về (đúng phạm vi đã chốt).
- Trang doanh thu đối tác không còn điều hướng sang trang state “Đã xác nhận bảng kê”/“Bảng kê đang được rà soát” mà cập nhật kết quả ngay trên trang; hai trang state chỉ còn dùng cho mục đích trình bày trạng thái và đã bỏ ngày giả.
- Danh sách cụm sân của đối tác lấy từ `GET /courts/venues`; nếu cụm sân chưa được duyệt vẫn có thể xem bảng kê theo API backend hiện tại (backend không chặn theo trạng thái venue).

## Cập nhật sau review độc lập

Review độc lập: `D:\Sportsync\reports\reviews\2026-12-24-revenue-reconciliation-review.md`. Các finding frontend đã được xử lý:

- Trang đối tác không còn gắn nhãn “Chủ sân xác nhận lúc” cho thời điểm báo sai lệch khi vận hành xác nhận lại bảng kê; hiển thị “Chủ sân báo sai lệch lúc …” cho luồng này (Finding 1).
- Thêm helper `isResolutionRelevant` trong `src/lib/revenue-api.ts`; trang admin và lịch sử đối tác chỉ hiển thị khối kết luận vận hành khi còn hiệu lực với trạng thái hiện tại, tránh kết luận `RETURNED` cũ sau khi chủ sân xác nhận lại (Finding 2).
- Trang admin ẩn thông báo rỗng khi tải danh sách lỗi (Finding 3).
- Đổi nhãn “Mã bảng kê: <UUID>” thành “ID bản ghi: <UUID>” để không nhầm với mã nghiệp vụ `DS-…` (Finding 6).

Báo cáo chi tiết đợt sửa: `D:\Sportsync\Sportsync-frontend\reports\tasks\2026-12-24-revenue-reconciliation-review-fixes.md`.
