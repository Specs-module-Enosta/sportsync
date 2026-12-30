# Đồng bộ cột booking của trận thủ công — 2026-12-30

- Base: `staging` sau PR #15; nhánh: `fix/manual-match-legacy-schema`.
- Lỗi: `POST /matches` ở chế độ `MANUAL` trả 500 (`23502`) trên staging do `match_rooms.court_booking_id` bị NOT NULL dù schema TypeScript và luồng thủ công cho phép null.
- Thay đổi: migration `player/0011_allow_legacy_manual_match.sql` nới constraint theo schema hiện tại; journal và test migration được cập nhật.
- Test: `npm run lint`, `npm run build`, `npx wrangler deploy --dry-run --env staging` đạt; `npm test` 195 pass, 3 DB tests skip trong suite chung; chạy riêng cả 3 DB tests trên PostgreSQL dùng một lần đều đạt; `npm run db:migrate` trên PostgreSQL dùng một lần đạt. Không chạy migration trực tiếp trên staging/production từ máy local.
- Rủi ro: việc bỏ NOT NULL không thay đổi dữ liệu hiện có; các quan hệ đối tác vẫn được kiểm tra khi tạo trận theo slot.
