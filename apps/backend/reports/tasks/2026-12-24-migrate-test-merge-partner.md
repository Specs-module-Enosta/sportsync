# Migration, kiểm thử và merge cổng đối tác — backend

## Kết quả

- Người dùng xác nhận `.env` trỏ đến **nhánh Neon kiểm thử** và cho phép áp dụng 0005–0007 dù lịch sử đã phân kỳ. `npm run db:migrate` thành công; hậu kiểm chỉ đọc xác nhận ba entry mới có hash khớp, 5 cột guest booking và bảng đối soát (22 cột, 3 FK, unique venue/period, index status).
- **Chưa khắc phục phân kỳ cũ:** hash 0001–0004 khác file hiện tại; hai record áp dụng ngoài journal hiện tại. Không sửa journal thủ công, không suy diễn an toàn cho production.
- `npm run lint`, `npm test` (**82/82**), `npx wrangler deploy --dry-run --env staging` đạt. Smoke test Node/Worker với Neon kiểm thử: readiness/public venues 200, truy vấn ngày sai 400, thiếu phiên 401; truy vấn booking/doanh thu/đối soát chỉ đọc chạy được nhưng kết quả rỗng.
- Commit tính năng `30189b4` từ `feat/venue-owner-approval` được fast-forward vào local `develop`. Khi xác minh: `develop...feat/venue-owner-approval` là `0/0`, cây làm việc sạch, local `develop` trước `origin/develop` một commit. **Không push hoặc deploy.**

## Giới hạn

Chưa kiểm thử E2E đăng nhập, thao tác ghi, cạnh tranh booking và quy trình thanh toán thực trên Neon; không seed tài khoản hay giao dịch giả. Merge không đồng nghĩa toàn website đã hoàn tất. Xem báo cáo tổng `../../../reports/tasks/2026-12-24-migrate-test-merge-partner.md`.
