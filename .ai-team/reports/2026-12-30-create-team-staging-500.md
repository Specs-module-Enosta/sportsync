# Staging tạo đội: lỗi 500 do schema cũ

- Nhánh: `fix/create-team-internal-error` (từ `staging`).
- Chẩn đoán bằng Cloudflare live logs và request được xác thực trên staging:
  - `POST /matches` trả 500, PostgreSQL `22003`: `match_rooms.max_level` là `numeric(2,1)` nên không lưu được giá trị `10`.
  - `GET /wallets/me` trả 500, PostgreSQL `42703`: thiếu `wallet_transactions.match_payment_id`.
  - Giao dịch tạo trận thử trả 500 và không tạo được bản ghi; không đặt sân đối tác.
- Sửa: migration `0010` nới `max_level` lên `numeric(3,1)` **chỉ nếu cột đang hẹp hơn**, bổ sung các thay đổi ví còn thiếu theo migration `0001` bằng thao tác tương thích/idempotent. Không xóa bảng, cột hay dữ liệu.
- Kiểm thử: 2 test migration trên PostgreSQL dùng một lần (legacy và schema mới) đạt; migration đầy đủ trên PostgreSQL dùng một lần đạt; lint, build, Worker dry-run đạt; `npm test` đạt 195, bỏ qua 2 test cần `TEST_DATABASE_URL` trong suite chung (đã chạy riêng và đạt). Lần chạy đầu thất bại do kiểm tra cũ cố định 10 migrations; đã cập nhật và chạy lại thành công.
- Trạng thái: đã xác minh bản sửa trên môi trường thử độc lập; staging chưa được triển khai/kiểm tra lại.
- Yêu cầu hiệu năng bổ sung: ảnh Cloudflare hiển thị Request duration P99 1.39 s, CPU P99 396 ms, Wall P99 1.79 s, Startup P99 197 ms. Chưa có dữ liệu trước/sau để quy các chỉ số này cho lỗi 500; không giảm độ an toàn xác thực hoặc che lỗi để tối ưu chỉ số.
