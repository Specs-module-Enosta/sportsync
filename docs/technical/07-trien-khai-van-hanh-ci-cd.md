# 07. Triển khai, vận hành và CI/CD

Tài liệu này trả lời: hệ thống chạy ở đâu, làm sao đưa thay đổi lên môi trường thật, và kiểm tra hệ thống đang sống hay chết bằng cách nào.

## 1. Bức tranh tổng thể

```text
 Nhánh staging ──push──> GitHub Actions ──(CI pass)──> deploy Worker staging (sportsync-backend-staging)
        │                       │                        + chạy migration + seed vào DB staging
        │                       └──> đẩy ảnh Docker lên GHCR (tag staging, sha-...)
        │
 Nhánh develop ──push──> GitHub Actions ──(CI pass)──> deploy Worker production (sportsync-backend)
 (nhánh mặc định,          │                           + chạy migration + seed vào DB production
  coi là production)       └──> đẩy ảnh Docker lên GHCR (tag develop, latest, sha-...)

 Vercel (frontend)  ──tự build khi nhánh được nối──>  sportsync-frontend.vercel.app (production)
        │                                            sportsync-frontend-staging.vercel.app (staging)
        └── rewrite /api/* theo hostname ──> Worker production hoặc staging tương ứng

 Người dùng ──> Vercel (giao diện) ──/api/*──> Cloudflare Worker ──> Neon PostgreSQL
                                                       ├──> PayOS (thanh toán)
                                                       ├──> Firebase (push)
                                                       ├──> Cloudinary (ảnh)
                                                       └──> Nominatim (toạ độ)
```

Hai nhánh quan trọng:

| Nhánh | Vai trò | Môi trường GitHub Actions | Worker | Frontend |
| --- | --- | --- | --- | --- |
| `develop` | Nhánh mặc định, được xem là **production** | `production` | `sportsync-backend` | `sportsync-frontend.vercel.app` |
| `staging` | Thử nghiệm trước khi lên production | `staging` | `sportsync-backend-staging` | `sportsync-frontend-staging.vercel.app` |

> Quy ước nhánh này ghi rõ trong `.github/workflows/ci.yml`: `develop` → production, còn lại → staging. Pull request vào `develop` được kiểm tra với cấu hình Wrangler `production`.

## 2. Chạy local

### 2.1 Cách khuyến nghị: Docker Compose

Yêu cầu: đã cài Docker Desktop.

1. Tạo file `apps/backend/.env` từ mẫu `apps/backend/.env.example`, điền `DATABASE_URL` (Neon), `AUTH_SECRET` (tối thiểu 32 ký tự), và tuỳ chọn PayOS/Cloudinary/Firebase nếu muốn thử các phần đó. `apps/frontend/.env` là tuỳ chọn.
2. Chạy ở thư mục gốc:

```powershell
docker compose up --build -d
```

3. Mở:
   - Frontend: http://localhost:5173 (thử `http://localhost:5173/api/health` để kiểm tra proxy)
   - Backend: http://127.0.0.1:3000 (thử `/health` và `/health/ready`)

Thông số trong `compose.yaml`:

| Service | Image/Dockerfile | Cổng | Ghi chú |
| --- | --- | --- | --- |
| `backend` | `apps/backend/Dockerfile.dev` (tsx watch) | `127.0.0.1:3000` | Mount mã nguồn để hot reload; `PORT=3000`; `CORS_ALLOWED_ORIGIN=http://localhost:5173`; healthcheck gọi `/health` |
| `frontend` | `apps/frontend/Dockerfile.dev` (Vite) | `127.0.0.1:5173` | Chỉ khởi động sau khi backend healthy; `VITE_API_URL=/api`; proxy `/api` → `http://backend:3000` |

Lưu ý: thư mục `node_modules` trong container nằm ở volume riêng (`backend_node_modules`, `frontend_node_modules`). Nếu thay đổi dependency, cần làm mới (xem README gốc) hoặc chạy `docker compose down` và `up --build` lại.

Dừng hệ thống: `docker compose down` (thêm `-v` nếu muốn xoá volume `node_modules`).

### 2.2 Chạy trực tiếp bằng Node (không Docker)

Yêu cầu Node.js 24.x. Tại thư mục gốc:

```powershell
npm run install:all
Copy-Item apps/backend/.env.example apps/backend/.env   # rồi sửa file .env
npm run db:migrate
npm run db:seed
```

Chạy 2 terminal riêng (PowerShell 5.1 không dùng `&&`, hãy chạy từng lệnh):

```powershell
# Terminal 1 - backend (tsx watch, đọc apps/backend/.env, mặc định cổng 3000)
npm run dev:backend

# Terminal 2 - frontend (Vite, cổng 5173)
$env:BACKEND_PROXY_TARGET="http://127.0.0.1:3000"
npm run dev:frontend
```

**Lưu ý quan trọng**: `apps/frontend/vite.config.ts` mặc định proxy `/api` sang `http://127.0.0.1:8080`, trong khi backend mặc định chạy cổng `3000`. Nếu chạy tay (không Docker), phải đặt `BACKEND_PROXY_TARGET=http://127.0.0.1:3000` như trên, hoặc đặt `VITE_API_URL=http://localhost:3000` trong `apps/frontend/.env` (khi đó trình duyệt gọi thẳng backend; backend cần `CORS_ALLOWED_ORIGIN=http://localhost:5173`). Docker Compose đặt sẵn biến proxy này nên không bị lỗi.

Lưu ý khác:

- Root script `dev:backend` chạy `tsx watch --env-file=.env src/server.ts` — **bắt buộc** có `apps/backend/.env`, nếu không sẽ lỗi.
- Backend còn script `npm run dev` (build rồi `node --watch dist/server.js`, không đọc `.env` trừ khi tự truyền) — tiện cho việc chạy thử bản build; `npm start` chạy `node --env-file-if-exists=.env dist/server.js`.
- Bản Node **không có cron** (không tự chốt trận, không gửi push, không sinh slot hằng ngày). Muốn thử các việc đó phải dùng Cloudflare Worker (local bằng `wrangler dev --test-scheduled`) hoặc gọi logic tương ứng trong test.

### 2.3 Các lệnh kiểm tra và build

| Việc | Ở thư mục gốc | Trong `apps/backend` | Trong `apps/frontend` |
| --- | --- | --- | --- |
| Cài dependency | `npm run install:all` | `npm ci` | `npm ci` |
| Lint / type check | `npm run lint` | `npm run lint` (`tsc --noEmit`) | `npm run lint` (ESLint) |
| Type check riêng | `npm run typecheck` | — | `npm run typecheck` (`tsc --noEmit`) |
| Test | `npm test` | `npm test` (build + `node --test test/*.test.mjs`) | **Chưa có** (chỉ có bước `test:ci --if-present` = không làm gì) |
| Build | `npm run build` | `npm run build` (`tsc` → `dist/`) | `npm run build` (`vite build` → `dist/`) |
| Kiểm tra bundle Worker | `npm run worker:dry-run` | `npx wrangler deploy --dry-run --env staging` | — |

Ghi chú: test backend import mã đã biên dịch trong `dist/`, nên khi muốn chạy 1 file test phải build trước (`npm run build` rồi `node --test test/app.test.mjs`).

## 3. Cơ sở dữ liệu: migration và seed

### 3.1 Migration

- File schema: `apps/backend/src/db/schema/*.ts` (13 file, 32 bảng).
- File SQL: `apps/backend/src/db/migrations/` — `0000_baseline.sql` + 9 migration bổ sung theo thư mục con (`player/`, `system/`, `venue/`), đăng ký trong `meta/_journal.json`.
- Tạo migration mới: sửa schema → `npm run db:generate` (Drizzle Kit so sánh schema và sinh SQL) → đọc lại SQL, đảm bảo không phá dữ liệu → commit.
- Áp dụng migration: `npm run db:migrate`. Trước khi gọi Drizzle, script `src/db/sync-baseline-migrations.mjs` chạy để đồng bộ baseline cho các DB đã tồn tại từ trước monorepo (DB trống thì bỏ qua để Drizzle chạy toàn bộ từ baseline).
- `drizzle.config.ts` tự đọc `.env` nếu có, nên lệnh migration cục bộ dùng `DATABASE_URL` trong `apps/backend/.env`.
- **Cảnh báo**: `.env` cục bộ có thể đang trỏ vào database thật (theo ghi chú vận hành trước đây). Luôn kiểm tra kỹ trước khi chạy `db:migrate`/`db:seed`.
- Migration **chỉ đi tới**, không có migration rollback (down) trong repo. Khi deploy, migration chạy trước khi Worker mới được đưa lên; nếu deploy lỗi giữa chừng, DB có thể đi trước code (xem [08-kiem-thu-chat-luong-va-rui-ro.md](./08-kiem-thu-chat-luong-va-rui-ro.md)).

### 3.2 Seed (dữ liệu mẫu)

`npm run db:seed` chạy lần lượt 4 seed, **idempotent** (chạy lại không nhân đôi):

| Seed | Tác dụng | Hành vi khi chạy lại |
| --- | --- | --- |
| `db:seed:accounts` | Tạo 3 tài khoản mẫu (`player@sportsync.dev`, `owner@sportsync.dev`, `admin@sportsync.dev`) với mật khẩu cố định trong mã nguồn (xem `README` backend; tài liệu này không chép mật khẩu) | **Ghi đè** `password_hash`, `role`, `status = Active`, `display_name`, `phone` về giá trị mẫu; đặt lại số dư ví player mẫu về 10.000.000 VND |
| `db:seed:sports` | 3 môn `FOOTBALL` (cọc 20.000, giữ chỗ 10 phút, cutoff 120 phút, quyết toán 15 phút), `PICKLEBALL` (20.000/10/120/15), `BADMINTON` (10.000/10/120/15) | Cập nhật lại cấu hình mặc định của 3 môn (bật lại `is_active = true`) |
| `db:seed:settings` | 1 dòng `platform_settings` mặc định (`SportSync`, email/SĐT hỗ trợ mẫu) | Không làm gì nếu đã có |
| `db:seed:venues` | 3 cụm sân mẫu ở Đà Nẵng cho owner mẫu + sân con + slot 17:00–20:00 cho 7 ngày tới | Tìm sân mẫu theo chủ sân + tên; nếu đã có thì **ghi đè** về `ACTIVE`, xoá cờ đình chỉ (`suspended_at = null`), đặt lại sân con `ACTIVE` và bổ sung slot còn thiếu |

**Điểm cần biết**: pipeline deploy backend hiện chạy `npm run db:seed` ở **cả production** sau khi migration. Nghĩa là mỗi lần deploy, 3 tài khoản mẫu bị đặt lại mật khẩu/role/trạng thái, ví player mẫu được đặt lại 10.000.000 VND và 3 cụm sân mẫu trở lại `ACTIVE`. Xem khuyến nghị xử lý ở tài liệu 08.

### 3.3 Tài khoản mẫu có sẵn

- `player@sportsync.dev` — role `PLAYER`, có ví 10.000.000 VND.
- `owner@sportsync.dev` — role `VENUE_OWNER`, có ví 0 VND, sở hữu 3 cụm sân mẫu.
- `admin@sportsync.dev` — role `ADMIN`, không có ví.

Tất cả dùng chung mật khẩu mẫu cố định trong `src/db/seeds/system/accounts.ts`; không dùng cho môi trường công khai khi chưa đổi quy trình seed.

## 4. CI/CD trên GitHub Actions

File duy nhất: `.github/workflows/ci.yml`.

### 4.1 Khi nào chạy?

- `push` vào `develop` hoặc `staging`.
- `pull_request` vào `develop` hoặc `staging`.
- Chạy tay (`workflow_dispatch`) với tuỳ chọn `publish_images` (mặc định `true`).
- Có cơ chế `concurrency`: các lần chạy cùng nhóm bị huỷ ngang nếu là pull request (tiết kiệm tài nguyên).

### 4.2 Job `changes` — phát hiện app thay đổi

So sánh danh sách file thay đổi để bật/tắt các job sau:

- Backend được coi là thay đổi nếu có file trong `apps/backend/`, hoặc `.github/workflows/ci.yml`, `package.json`, `compose.yaml`.
- Frontend tương tự với `apps/frontend/`.
- Sửa tài liệu trong `docs/` **không** kích hoạt CI backend/frontend.
- Với `workflow_dispatch`, luôn bật cả hai.

### 4.3 Job `backend-ci`

Chạy trên Ubuntu, Node 24, có service PostgreSQL 18 tạm:

1. `npm ci`.
2. `npm run lint` (TypeScript).
3. `npm test` (build rồi chạy 24 file test bằng `node --test`).
4. `npm run build`.
5. **Chặn migration phá hoại**: tìm các câu lệnh `DROP TABLE`, `TRUNCATE`, `DELETE FROM`, `ALTER TABLE ... DROP COLUMN` trong `src/db/migrations/*.sql` — thấy là fail. *(Lưu ý: mẫu tìm kiếm chỉ quét file `.sql` nằm trực tiếp trong thư mục migrations, không quét thư mục con `player/`, `system/`, `venue/` — xem tài liệu 08.)*
6. **Chạy migration** lên PostgreSQL tạm (`DATABASE_URL` trỏ vào service Postgres) để chắc chắn SQL hợp lệ từ đầu.
7. **Kiểm tra bundle Worker**: `npx wrangler deploy --dry-run --env <production|staging>` tuỳ nhánh đích (`production` cho `develop`/PR vào `develop`, ngược lại `staging`). Bước này không deploy thật, chỉ xác nhận build Worker được.

### 4.4 Job `frontend-ci`

Chạy trên Ubuntu, Node 24:

1. `npm ci`.
2. `npm run typecheck`.
3. `npm run lint`.
4. `npm run test:ci --if-present` — hiện tại **không có test** nên bước này trôi qua.
5. `npm run build`.
6. Lưu `apps/frontend/dist/` thành artifact `frontend-dist` trong 7 ngày.

### 4.5 Job `publish-backend`, `publish-frontend`

- Chỉ chạy khi: sự kiện `push` hoặc `workflow_dispatch` có `publish_images = true`, **và** app tương ứng có thay đổi, **và** CI của app đó đã pass. Pull request không bao giờ đẩy ảnh.
- Đăng nhập GHCR bằng `GITHUB_TOKEN` và build/push ảnh Docker:
  - `ghcr.io/specs-module-enosta/sportsync-monorepo-backend`
  - `ghcr.io/specs-module-enosta/sportsync-monorepo-frontend`
- Tag ảnh: tên nhánh (`develop`/`staging`), `sha-<short>`, thêm `latest` khi nhánh là `develop`, thêm `staging` khi nhánh là `staging`.
- Ảnh frontend nhận build-arg `VITE_API_URL`, `VITE_APP_NAME` từ biến (vars) của repository/organization.

### 4.6 Job `deploy-backend`

- Điều kiện: sự kiện `push` (không chạy cho PR), backend có thay đổi, `backend-ci` pass.
- Chạy trong GitHub Environment `production` (khi nhánh `develop`) hoặc `staging` (nhánh khác) → có thể đặt người duyệt bắt buộc (required reviewers) cho `production` trong phần cài đặt Environment của GitHub.
- Bước kiểm tra cấu hình: cần có secret `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DATABASE_URL` của environment đó. Nếu thiếu, job chỉ **cảnh báo và bỏ qua** các bước deploy (không báo đỏ).
- Nếu đủ cấu hình:
  1. `npm ci`, `npm run build` trong `apps/backend`.
  2. `npm run db:migrate` với `DATABASE_URL` của environment.
  3. `npm run db:seed` (chạy tất cả seed, kể cả tài khoản/sân mẫu — xem mục 3.2).
  4. `npx wrangler deploy --env production|staging`.
  5. Smoke test: gọi `GET <WORKER_URL>/health/ready` tối đa 6 lần, cách 5 giây; thất bại cả 6 lần thì job fail. `WORKER_URL` lấy từ biến `WORKER_URL` của environment nếu có, nếu không dùng URL mặc định `https://sportsync-backend.levanhuy06042003.workers.dev` (production) hoặc `https://sportsync-backend-staging.levanhuy06042003.workers.dev` (staging).

**Chưa có tự động**: workflow này **không deploy frontend** và không gọi Vercel. Frontend được Vercel tự build/deploy theo tích hợp Git (README gốc hướng dẫn đặt Root Directory `apps/frontend`, hoặc dùng `vercel.json` ở gốc repo). Cần xác nhận cấu hình Vercel thực tế trong dashboard.

### 4.7 Biến và bí mật (secrets) cần cấu hình trên GitHub

| Loại | Tên | Dùng ở đâu |
| --- | --- | --- |
| Environment secret | `DATABASE_URL` | `deploy-backend` (Neon, theo từng environment) |
| Environment secret | `CLOUDFLARE_API_TOKEN` | `deploy-backend` |
| Environment secret | `CLOUDFLARE_ACCOUNT_ID` | `deploy-backend` |
| Environment/Repository variable | `WORKER_URL` (tuỳ chọn) | Smoke test `/health/ready` |
| Repository variable | `VITE_API_URL`, `VITE_APP_NAME` (tuỳ chọn) | Build ảnh Docker frontend |

Ngoài ra Worker cần các bí mật riêng (không nằm trong repo, đặt bằng `wrangler secret put <TÊN> --env staging|production` hoặc qua dashboard Cloudflare):

`DATABASE_URL`, `AUTH_SECRET`, `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `CLOUDINARY_URL`.

Workflow deploy chỉ kiểm tra `DATABASE_URL`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; nếu thiếu `AUTH_SECRET` thì ứng dụng vẫn chạy nhưng đăng nhập sẽ lỗi cấu hình (backend yêu cầu `AUTH_SECRET` ≥ 32 ký tự), còn thiếu PayOS/Firebase/Cloudinary thì các tính năng tương ứng tự tắt/lỗi 503.

## 5. Cloudflare Worker

- Cấu hình: `apps/backend/wrangler.jsonc`; entry point `dist/worker.js` (sinh từ `src/worker.ts`).
- Hai environment: `staging` (`sportsync-backend-staging`) và `production` (`sportsync-backend`).
- Biến công khai (vars) đặt sẵn trong file:
  - `CORS_ALLOWED_ORIGIN`: `https://sportsync-frontend-staging.vercel.app` (staging) / `https://sportsync-frontend.vercel.app` (production).
  - `PAYOS_API_URL=https://api-merchant.payos.vn`, `PAYOS_RETURN_URL` và `PAYOS_CANCEL_URL` trỏ về trang giao dịch của frontend tương ứng.
- Cron của cả 2 environment:
  - `* * * * *` (mỗi phút): `closeDue` + `dispatchPendingNotifications`.
  - `10 17 * * *` (UTC = 00:10 giờ Việt Nam): thêm `generateScheduledCourtSlots` (sinh slot cho các sân có lịch tuần).
- `src/worker.ts` bọc từng job trong `try/catch` để một job lỗi không làm bỏ job khác; lỗi chỉ được ghi log (`console.error`).
- Không dùng `nodejs_compat`: mọi thứ chạy bằng Web API (Web Crypto, `fetch`) và driver Neon serverless.
- Gợi ý kiểm tra nhanh sau deploy: `GET /health` → `{"status":"ok"}`, `GET /health/ready` → `{"status":"ok","database":"connected"}`.

## 6. Frontend trên Vercel

- Có 2 file cấu hình rewrite giống nhau: `vercel.json` ở gốc repo và `apps/frontend/vercel.json`. Tuỳ cách đặt Root Directory trong Vercel mà file tương ứng được dùng; cả hai đều khai báo:
  - `/api/:path*` khi host là `sportsync-frontend.vercel.app` → `https://sportsync-backend.levanhuy06042003.workers.dev/:path*`
  - `/api/:path*` cho host khác → `https://sportsync-backend-staging.levanhuy06042003.workers.dev/:path*`
  - Mọi đường dẫn khác `/` → `/index.html` (SPA fallback, để tải lại trang con không bị 404).
- Biến môi trường frontend phải đặt trên Vercel (build-time): `VITE_API_URL` (nên là `/api`), `VITE_APP_NAME`, và nhóm `VITE_FIREBASE_*` (xem tài liệu 06). Mọi biến `VITE_*` đều công khai trong mã nguồn gửi xuống trình duyệt.
- Ảnh Docker frontend (dùng nginx, cổng 80) phục vụ file tĩnh và tự fallback về `index.html`, **không** có proxy `/api`; nếu triển khai ảnh này thì phải đặt `VITE_API_URL` là URL tuyệt đối của backend hoặc đặt reverse proxy phía trước.

## 7. Vận hành hằng ngày

### 7.1 Bảo trì hệ thống

- Admin bật khung bảo trì trong **Quản trị → Cài đặt hệ thống** (API `PATCH /admin/settings/maintenance`).
- Khi đang bảo trì: hầu hết API trả HTTP 503 với `{ "error": "MAINTENANCE", ... }`; frontend hiện banner bảo trì.
- Các đường **không bị chặn**: `/health`, `/public/settings`, `/admin/*`, `/users/signIn`, `/users/signOut`, `/users/me*`, `/payments/payos/webhook` (để admin còn vào xử lý, người dùng đăng nhập/đăng xuất được, và webhook thanh toán không bị mất).

### 7.2 Xem log và kiểm tra

- Log backend: xem trong Cloudflare Dashboard → Workers → chọn Worker → Logs (hoặc `wrangler tail --env production`). Không có hệ thống log tập trung hay cảnh báo tự động trong repo.
- Log CI/deploy: tab Actions trên GitHub.
- Log cron: nằm trong log Worker; lỗi cron được ghi `Scheduled job failed: <tên job>`.
- Không có dashboard giám sát uptime/alert; hiện dựa vào smoke test `/health/ready` sau deploy.

### 7.3 Rollback và sự cố

- **Backend code**: có thể triển khai lại phiên bản trước bằng Cloudflare dashboard (Deployments → Rollback) hoặc `wrangler rollback --env production`. Ảnh Docker các phiên bản trước nằm trên GHCR với tag `sha-...`/`develop`/`latest`.
- **Database**: không có migration down; rollback code không rollback schema. Vì vậy thay đổi schema phải tương thích ngược (additive) như các migration hiện có. Neon có tính năng branch/restore (khôi phục theo thời điểm) nhưng repo không có quy trình tự động cho việc này — cần xác nhận gói dịch vụ và quy trình thực tế của team.
- **Frontend**: Vercel hỗ trợ Instant Rollback về deployment trước trong dashboard.
- **Sự cố PayOS webhook**: kiểm tra log Worker; lệnh nạp/thanh toán có trạng thái `NEEDS_RECONCILIATION` sẽ không tự cộng tiền; người dùng/admin thấy thông báo; cần đối soát thủ công theo quy trình trong `apps/backend/docs/match-payment.md`.

### 7.4 Việc không nằm trong quy trình tự động (cần làm tay)

- Tạo/cập nhật bí mật cho Worker (`wrangler secret put`).
- Đăng ký URL webhook trên trang quản trị PayOS cho từng môi trường.
- Cấu hình Firebase (service account, VAPID key, domain được phép) và Cloudinary.
- Deploy frontend (Vercel tự làm hoặc thao tác tay).
- Backup/khôi phục dữ liệu Neon, quản lý chi phí/hạn mức.

Xem thêm các rủi ro và việc cần kiểm tra ở [08-kiem-thu-chat-luong-va-rui-ro.md](./08-kiem-thu-chat-luong-va-rui-ro.md).
