# Staging: manual match legacy booking reference

- Base: `staging` sau PR #15. Luồng UI chọn sân đối tác đã xác nhận `POST /matches` 201 và hủy test 200 trên staging; `GET /wallets/me` cũng 200.
- Trong quá trình xác minh, API tạo trận thủ công vẫn trả 500. Cloudflare live log cho biết PostgreSQL `23502`: `match_rooms.court_booking_id` còn `NOT NULL` trên DB cũ, trong khi schema ứng dụng cho phép `null`.
- Migration mới `0011` chỉ bỏ yêu cầu NOT NULL, không xóa cột hay dữ liệu. Test PostgreSQL dùng một lần xác nhận có thể tạo hàng không booking và chạy lại migration.
- Chỉ số P99 Cloudflare biến động theo cửa sổ thời gian, chưa thể khẳng định đã giảm nhờ sửa lỗi; tiếp tục đánh giá cron nếu CPU P99 còn cao.
