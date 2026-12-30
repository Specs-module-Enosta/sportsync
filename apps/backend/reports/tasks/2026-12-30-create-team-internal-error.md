# Sửa lỗi tạo đội staging — 2026-12-30

- Nhánh: `fix/create-team-internal-error`, base: `staging`.
- Nguyên nhân: PostgreSQL staging còn `match_rooms.max_level numeric(2,1)` và thiếu `wallet_transactions.match_payment_id`, trong khi schema ứng dụng đã yêu cầu `numeric(3,1)` và cột ví.
- Thay đổi: `src/db/migrations/player/0010_restore_legacy_match_wallet_columns.sql` đối chiếu schema cũ, nới cột số và bổ sung phần còn thiếu của migration ví; `src/db/migrations/meta/_journal.json` đăng ký migration; `test/legacy-match-wallet-migration.test.mjs` kiểm tra legacy/current schema và tính chạy lại an toàn; `test/users-profile-baseline-migration.test.mjs` cập nhật số migration.
- Kiểm tra: `npm run lint` đạt; `npm test` đạt (195 pass, 2 skip; 2 test DB đã chạy riêng và đạt); `npm run build` đạt; `npx wrangler deploy --dry-run --env staging` đạt; `npm run db:migrate` chỉ chạy trên PostgreSQL dùng một lần, đạt. Không chạy migration trên staging hay production bằng máy local.
- Rủi ro: PostgreSQL cần lock ngắn cho việc nới `max_level`. FK bổ sung ở trạng thái `NOT VALID` để không chặn dữ liệu cũ, áp dụng cho các bản ghi mới. Chưa kiểm chứng response sau triển khai staging. Chỉ số P99 Cloudflare cần đo lại sau khi xử lý lỗi 500; chưa có mục tiêu định lượng.
