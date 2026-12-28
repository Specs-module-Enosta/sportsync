# Lưu loại đấu của sân

- Nhánh/base: `feat/courts-match-formats` / `develop`.
- Yêu cầu: Lưu danh sách loại đấu phù hợp môn thể thao khi tạo sân.
- Thay đổi: `src/db/schema/venues.ts`, migration `0010_careless_donald_blake.sql` và metadata, `src/modules/courts/{match-formats,courts.schema,courts.service,courts.repository}.ts`, `test/courts.test.mjs`.
- API: `POST /courts` và `PATCH /courts/:courtId` hỗ trợ `matchFormats` (mảng mã như `1v1`, `2v2`, `5v5`, `7v7`, `11v11`); danh sách chủ sân và phản hồi tạo/cập nhật trả lại trường này. Trường tùy chọn để tương thích client cũ.
- Kiểm tra: `npm run lint` đạt; `npm test` đạt (108/108, bao gồm build); Wrangler `deploy --dry-run --env staging` đạt.
- Giới hạn: Chưa chạy migration hay thử database thực tế; phải áp dụng migration trước khi triển khai.
