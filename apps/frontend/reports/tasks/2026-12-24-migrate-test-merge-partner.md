# Kiểm thử và merge cổng đối tác — frontend

## Kết quả

- `npm run lint`, `npm run typecheck`, `npm run build` đạt trước merge. API tra cứu sân công khai chạy với Neon kiểm thử nhưng trả 0 sân; không thêm dữ liệu mẫu.
- Commit tính năng `770a2a2` từ `feat/venue-owner-approval` được fast-forward vào local `develop`. Khi xác minh: `develop...feat/venue-owner-approval` là `0/0`, cây làm việc sạch, local `develop` trước `origin/develop` một commit. **Không push hoặc deploy.**
- Backend tương ứng ở commit `30189b4` trên local `develop`; migration 0005–0007 đã áp dụng trên Neon kiểm thử, còn lịch sử/hash 0001–0004 cùng hai record ngoài journal vẫn phân kỳ.

## Giới hạn

Chưa kiểm thử browser/E2E với tài khoản thật; không xác nhận luồng đặt sân hoặc thanh toán thực. Trang chi tiết sân và đặt sân trực tiếp vẫn dùng mock và **chưa hoàn thiện**. Merge không đồng nghĩa toàn website đã hoàn tất. Xem báo cáo tổng `../../../reports/tasks/2026-12-24-migrate-test-merge-partner.md`.
