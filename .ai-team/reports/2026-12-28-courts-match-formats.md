# Loại đấu theo môn khi thêm sân

- Nhánh: `feat/courts-match-formats` (từ `develop`).
- Yêu cầu: Sau khi chọn môn thể thao, chọn một hoặc nhiều loại đấu bằng ô tích và lưu cùng sân.
- Phạm vi: Form thêm sân, POST/PATCH/GET sân của chủ sân, cột JSONB và migration cộng thêm.
- AC1: Cầu lông/Pickleball hiện 1 vs 1, 2 vs 2; bóng đá hiện 5 vs 5, 7 vs 7, 11 vs 11. Đạt.
- AC2: Đổi môn xóa các dấu tích cũ; form yêu cầu ít nhất một loại với ba môn trên. Đạt.
- AC3: API kiểm tra loại đấu theo môn, chống trùng và trả về dữ liệu lưu; client cũ có thể tạo sân không có trường mới. Đạt.
- AC4: Đổi môn bằng PATCH mà không gửi loại đấu sẽ xóa loại đấu cũ, tránh dữ liệu không khớp. Đạt.
- Kiểm tra: Backend lint, build, 108 tests, Wrangler staging dry-run; frontend typecheck, lint, build: đều thành công. `git diff --check`: thành công (chỉ cảnh báo chuyển LF/CRLF).
- Đánh giá: Không có phát hiện Critical/High/Medium. Không chạy migration hoặc thử ghi DB thật. Không kiểm tra giao diện trên trình duyệt với tài khoản chủ sân.
- Cần làm: Áp dụng migration `0010_careless_donald_blake.sql` vào môi trường đích theo quy trình được phê duyệt trước khi triển khai ứng dụng.
