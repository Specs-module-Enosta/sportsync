# 02. Kiến trúc codebase và cách tìm tính năng

Mục đích: giúp bạn biết mỗi phần của hệ thống nằm ở đâu, khi đội kỹ thuật nói "sửa ở module X / trang Y" thì đó là gì.

## 1. Sơ đồ thư mục monorepo

```text
sportsync/                        # Thư mục gốc (không phải Git repo theo từng app con)
├── package.json                  # Script tổng: lint, test, build, db:*, docker:*
├── compose.yaml                  # Docker Compose chạy backend + frontend local
├── vercel.json                   # Cấu hình Vercel cho frontend + rewrite /api/* -> Worker
├── docs/
│   ├── notifications.md          # Tài liệu thông báo/FCM có sẵn
│   └── technical/                # Bộ tài liệu này
├── .github/workflows/ci.yml      # Pipeline CI/CD duy nhất
└── apps/
    ├── backend/                  # Ứng dụng API
    │   ├── src/
    │   │   ├── app.ts            # Khai báo toàn bộ route + middleware
    │   │   ├── worker.ts         # Entry point Cloudflare Worker + cron
    │   │   ├── server.ts         # Entry point Node server + graceful shutdown
    │   │   ├── types.ts          # Kiểu dữ liệu dùng chung (AppEnv, AuthUser)
    │   │   ├── errors.ts         # AppError (lỗi nghiệp vụ có mã HTTP)
    │   │   ├── geocoding.ts      # Gọi Nominatim (địa chỉ <-> toạ độ)
    │   │   ├── location-code.ts  # Xử lý Plus Code
    │   │   ├── middlewares/      # auth, cors, error-handler, maintenance, trusted-origin
    │   │   ├── modules/          # Nghiệp vụ chia theo miền (xem bảng dưới)
    │   │   └── db/
    │   │       ├── client.ts     # withDb(): tạo Pool + Drizzle cho mỗi request
    │   │       ├── schema/       # 13 file định nghĩa 32 bảng (index.ts gom quan hệ)
    │   │       ├── migrations/   # SQL migration đã commit
    │   │       └── seeds/        # Dữ liệu mẫu idempotent (chạy lại không nhân đôi)
    │   ├── test/                 # 24 file test node:test
    │   ├── test-local/           # Test tích hợp với DB thật (không chạy trong npm test)
    │   ├── docs/match-payment.md # Tài liệu chi tiết lifecycle trận + thanh toán
    │   ├── Dockerfile            # Ảnh production (node:24-alpine, multi-stage)
    │   ├── Dockerfile.dev        # Ảnh dev (tsx watch)
    │   ├── wrangler.jsonc        # Cấu hình Worker cho env staging/production + cron
    │   ├── drizzle.config.ts     # Cấu hình Drizzle Kit
    │   └── package.json
    └── frontend/                 # Ứng dụng web
        ├── src/
        │   ├── main.tsx          # Khởi tạo React + BrowserRouter
        │   ├── App.tsx           # Layout chung, route, guard, banner bảo trì, footer
        │   ├── config.js/.d.ts   # API_URL, APP_NAME từ biến VITE_*
        │   ├── style.css         # Tailwind CSS 4
        │   ├── lib/              # 20 file: 15 file gọi API + 5 tiện ích (firebase, map, format, nháp tạo đội, QR)
        │   ├── pages/            # Trang theo nhóm: public, player, partner, admin, states
        │   └── ui/               # Component tái dùng (Button, Badge, AppHeader, VenueCard, ...)
        ├── public/               # favicon, logo, firebase-messaging-sw.js
        ├── docs/                 # web-push-fcm.md, ci-cd.md (có thể cũ), agent-skills.md
        ├── reports/              # Nhật ký từng task của đội phát triển
        ├── Dockerfile            # Ảnh production (build Vite + nginx)
        ├── nginx.conf            # Cấu hình nginx phục vụ SPA
        ├── vercel.json           # Bản cấu hình Vercel trong thư mục frontend
        └── package.json
```

## 2. Backend: 4 lớp, 16 module (17 file route)

### 2.1 Luồng xử lý một request

```text
Request HTTP
  -> middleware chung: CORS (cors.ts) -> bảo trì (maintenance.ts)
  -> middleware theo nhóm route: requireAuth / requireTrustedOrigin / kiểm tra role
  -> routes (định nghĩa đường dẫn + gọi controller)
  -> controller (đọc/kiểm tra dữ liệu vào bằng Zod, set cookie, trả JSON)
  -> service (nghiệp vụ, phân quyền, gọi provider ngoài, ném AppError)
  -> repository (truy vấn Drizzle)
  -> PostgreSQL (Neon) qua withDb()
Lỗi -> error-handler.ts -> JSON { "error": "..." } với mã HTTP tương ứng
```

Quy ước đáng nhớ:

- **Không có ORM tự động ngoài Drizzle**: mọi truy vấn viết trong repository.
- **`withDb()` mở một connection pool mới cho mỗi lần gọi rồi đóng lại** (`apps/backend/src/db/client.ts`) — phù hợp Cloudflare Worker không giữ kết nối lâu dài; đổi lại tốn một chút chi phí kết nối.
- **Import tương đối phải có đuôi `.js`** do dùng TypeScript `NodeNext`.
- **Route đăng ký tập trung** trong `apps/backend/src/app.ts`; 2 runtime Node/Worker dùng chung `app.ts`, chỉ khác entry point.

### 2.2 Bảng module backend

| Module | Thư mục | Prefix API | Ai dùng | Việc chính |
| --- | --- | --- | --- | --- |
| Auth | `modules/system/auth` | `/users/signUp`, `/signIn`, `/signOut`, `/changePassword` | Mọi người | Đăng ký, đăng nhập, đăng xuất, đổi mật khẩu |
| Users | `modules/system/users` | `/users` | Người dùng đã đăng nhập | Hồ sơ cá nhân, xem user theo id |
| Settings | `modules/system/settings` | `/public/settings` | Công khai | Thông tin hệ thống, chính sách huỷ, trạng thái bảo trì |
| Notifications | `modules/system/notifications` | `/notifications` | Người dùng đã đăng nhập | Danh sách thông báo, đọc, token FCM; dịch vụ gửi push |
| Player | `modules/player/player` | `/players` | PLAYER | Tổng quan, đội, điểm danh QR, danh sách chờ, lịch sử, kỹ năng, booking, SOS |
| Matches | `modules/player/matches` | `/matches`, `/bookings`, `/admin/sports`, `/payments/payos/webhook`, `/court-slots` | PLAYER, VENUE_OWNER, ADMIN, PayOS | Vòng đời trận, thanh toán/hoàn tiền, cấu hình môn, webhook, slot trống |
| Wallets | `modules/player/wallets` | `/wallets` | Nguời dùng đã đăng nhập | Ví, nạp tiền, lịch sử giao dịch |
| Reviews | `modules/player/reviews` | `/reviews` | PLAYER + công khai | Đánh giá sau trận, đánh giá công khai |
| Chat | `modules/player/chat` | `/players/teams` | PLAYER | Chat nhóm theo trận |
| Public venues | `modules/public/public-venues` | `/public/venues` | Công khai | Danh sách/chi tiết sân + slot trống |
| Public discovery | `modules/public/public-discovery` | `/public/teams`, `/public/sos` | Công khai | Đội đang mở, yêu cầu SOS |
| Public sports | `modules/public/public-sports` | `/public/sports` | Công khai | Danh sách môn đang bật |
| Courts | `modules/venue/courts` | `/courts`, `/admin/venues` | VENUE_OWNER, ADMIN | Hồ sơ chủ sân, cụm sân, sân con, lịch, slot, giá, ảnh, toạ độ, duyệt/đình chỉ sân |
| Direct bookings | `modules/venue/direct-bookings` | `/bookings/direct` | PLAYER | Đặt slot trực tiếp không thanh toán online |
| Revenue | `modules/venue/revenue` | `/revenue`, `/admin/revenue` | VENUE_OWNER, ADMIN | Bảng kê doanh thu nửa tháng, xác nhận/khiếu nại/xử lý |
| Admin | `modules/admin/admin` | `/admin`, `/reports`, `/reputation` | ADMIN + người dùng (báo cáo/kháng nghị) | Quản trị toàn hệ thống, audit log, broadcast, cài đặt, báo cáo vi phạm, kháng nghị |

### 2.3 Middleware quan trọng

| File | Tác dụng |
| --- | --- |
| `middlewares/auth.ts` | `requireAuth`: bắt buộc cookie phiên hợp lệ + tài khoản `ACTIVE`; `optionalAuth`: có thì gắn người dùng, không có vẫn cho đi tiếp |
| `middlewares/trusted-origin.ts` | Chặn request thay đổi dữ liệu nếu `Origin` không trùng origin của API hoặc `CORS_ALLOWED_ORIGIN` (chống CSRF) |
| `middlewares/cors.ts` | Chỉ cấp header CORS cho đúng 1 origin cấu hình; preflight `OPTIONS` trả 204 hoặc 403 |
| `middlewares/maintenance.ts` | Khi đang trong khung bảo trì, trả 503 `{error:"MAINTENANCE"}` cho hầu hết API; miễn trừ `/health`, `/public/settings`, `/admin`, `/users/signIn`, `/users/signOut`, `/users/me`, webhook PayOS |
| `middlewares/error-handler.ts` | Đổi `HTTPException`/`AppError` thành JSON lỗi; lỗi bất ngờ trả 500 `Internal server error` và ghi log |

## 3. Frontend: trang, lib, UI

### 3.1 Cách tổ chức

- `src/App.tsx` đọc `allRoutes` từ `src/pages/registry.ts`, bọc route theo tiền tố:
  - `/doi-tac/*` → `OwnerGuard` (phải là `VENUE_OWNER`); 3 trang `/doi-tac/san-bang-gia`, `/doi-tac/lich-trong-bao-tri`, `/doi-tac/them-san` còn bị `VenueSetupGuard` (phải có ít nhất 1 cụm sân, nếu chưa có thì chuyển về tổng quan đối tác).
  - `/quan-tri/*` → `AdminGuard` (phải là `ADMIN`).
  - `/tao-doi-*` → `CreateTeamGuard` (phải là `PLAYER`; giữ bản nháp theo `ownerUserId`).
  - Các trang khác công khai (một số trang tự kiểm tra đăng nhập khi cần).
- Mọi trang được **lazy-load** (`React.lazy`) để tải theo nhu cầu.
- Layout chung: banner bảo trì + footer hỗ trợ/điều khoản/chính sách lấy từ `/public/settings`; ẩn footer ở khu `/quan-tri`.

### 3.2 Nhóm trang (96 route)

| Nhóm | File route | Số route | Nội dung |
| --- | --- | --- | --- |
| Public | `pages/public/routes-a.ts`, `routes-b.ts` | 32 | Trang chủ, khám phá đội/SOS, sân & bản đồ, đặt sân, đăng nhập/đăng ký, pháp lý, onboarding chủ sân, luồng tạo đội 4 bước, bản khách |
| Player | `pages/player/routes.ts` | 20 | Tổng quan, đội của tôi, lịch sử, giao dịch, trust score, kỹ năng, thông báo, đánh giá, báo cáo, hồ sơ, QR điểm danh, chat, quản lý đội trưởng, trạng thái đặt sân |
| Partner | `pages/partner/routes.ts` | 9 | Tổng quan, quản lý lượt đặt, sân & bảng giá, lịch trống/bảo trì, doanh thu & đối soát, thêm sân, chi tiết lượt đặt, thông tin cụm sân, thông tin chủ sân |
| Admin | `pages/admin/routes.ts` | 15 | Tổng quan, người chơi, đội, giao dịch & hoàn tiền, trust score, đánh giá, thông báo, sân đối tác, chi tiết hoàn tiền, duyệt đối tác, đối soát doanh thu, báo cáo vi phạm, cài đặt, môn thể thao, nhật ký quản trị |
| States | `pages/states/routes.ts` | 20 | Các màn hình trạng thái/kết quả (đặt sân thành công, chờ xác nhận, vào danh sách chờ, lời mời thay thế...) — phần lớn dùng lại trang `Payment` hoặc trang partner, một số là trang minh hoạ trạng thái |

Danh sách chi tiết theo tính năng: [03-tinh-nang-theo-vai-tro.md](./03-tinh-nang-theo-vai-tro.md).

### 3.3 Gọi API phía frontend

- Biến `VITE_API_URL` (mặc định `/api`) là gốc đường dẫn API; biến `VITE_APP_NAME` là tên hiển thị mặc định.
- Mỗi miền có một file trong `src/lib/*-api.ts` (ví dụ `auth-api.ts`, `matches-api.ts`, `courts-api.ts`, `revenue-api.ts`, `admin-api.ts`, `player-api.ts`, `wallet-api.ts`, `notifications-api.ts`, `chat-api.ts`, `reviews` nằm trong `player-profile-api.ts`…).
- Các lời gọi dùng `fetch(..., { credentials: "include" })` để trình duyệt gửi cookie phiên.
- Khi lỗi, API trả `{ "error": "thông điệp" }`; frontend hiển thị thông điệp đó cho người dùng.
- Một số hàm lưu nháp ở `sessionStorage` (ví dụ bản nháp tạo đội `create-team-draft.ts`, vai trò đã đăng nhập `sportsync.auth.role`); **server vẫn là nơi quyết định quyền cuối cùng**.

### 3.4 Thư viện UI

- Tailwind CSS v4 (cấu hình qua `@tailwindcss/vite`, không có file config riêng kiểu v3).
- Component nội bộ trong `src/ui/components/`: Accordion, AccountMenu, AppHeader, Avatar, Badge, BrandLogo, Button, MatchCard, NotificationMenu, PaymentQr, RegistrationRoleTabs, SportCard, VenueCard, VenueMap (+ LocationPicker), WalletMenu.
- Bản đồ dùng Leaflet + tile OpenStreetMap; QR dùng `qrcode.react`; push dùng Firebase SDK (`src/lib/firebase.ts` + `public/firebase-messaging-sw.js`).

## 4. "Muốn sửa tính năng X thì tìm ở đâu?"

| Tính năng | Trang frontend | API backend | Bảng dữ liệu chính |
| --- | --- | --- | --- |
| Đăng ký / đăng nhập / đổi mật khẩu | `pages/public/SignUp.tsx`, `SignIn.tsx`, `ChangePassword.tsx` | `system/auth` | `users`, `wallets` |
| Tìm sân, xem bản đồ | `pages/public/PartnerVenues.tsx`, `DaNangVenueMap.tsx`, `VenueDetails.tsx`, `VenueMapPage.tsx` | `public/public-venues` | `venues`, `courts`, `court_slots` |
| Đặt sân trực tiếp | `pages/public/VenueBookingSelectTimeSlot.tsx`, `VenueDetails.tsx` | `venue/direct-bookings` | `court_bookings`, `court_slots` |
| Tạo đội / vào đội / trận đấu | `pages/public/CreateTeamStep*.tsx`, `pages/player/PlayerMyTeams.tsx`, `PlayerMyTeamDetails.tsx`, `PlayerMatchHistory.tsx` | `player/matches`, `player/player` | `match_rooms`, `match_participants`, `match_payments`, `match_refunds` |
| Ví & nạp tiền | `pages/player/PlayerTransactions.tsx`, `pages/public/Payment.tsx` | `player/wallets`, `player/matches` (webhook) | `wallets`, `wallet_transactions`, `wallet_topups`, `wallet_topup_webhooks` |
| Quản lý sân của đối tác | `pages/partner/PartnerAddVenue.tsx`, `PartnerVenueComplexDetails.tsx`, `PartnerVenuePricing.tsx`, `PartnerAvailabilityMaintenance.tsx` | `venue/courts` | `venues`, `courts`, `court_slots`, `court_schedules` |
| Quản lý lượt đặt của đối tác | `pages/partner/PartnerBookingManagement.tsx`, `PartnerBookingDetails.tsx` | `player/matches` (`/bookings`) | `court_bookings`, `booking_manual_events` |
| Đối soát doanh thu | `pages/partner/PartnerRevenueReconciliation.tsx`, `pages/admin/AdminRevenueReconciliation.tsx` | `venue/revenue` | `reconciliation_statements` |
| Quản trị người dùng/đội/giao dịch | `pages/admin/Admin*.tsx` | `admin/admin` | `users`, `match_rooms`, `match_payments`, `match_refunds`, `violation_reports`, `reputation_appeals`, `admin_audit_log` |
| Thông báo | `ui/components/NotificationMenu`, `pages/player/PlayerNotificationCenter.tsx`, `pages/admin/AdminNotifications.tsx` | `system/notifications` | `notifications`, `fcm_device_tokens` |
| Chat nhóm | `pages/player/PlayerTeamChat.tsx` | `player/chat` | `team_messages`, `team_chat_reads` |

## 5. Quy ước & công cụ chất lượng

- **Backend**: chỉ có `tsc --noEmit` (không ESLint/Prettier), test bằng `node --test` trên mã đã build trong `dist/`.
- **Frontend**: ESLint (`eslint .`), typecheck riêng (`tsc --noEmit`), build bằng Vite; **chưa có test runner**.
- **Ngôn ngữ**: TypeScript ở cả hai ứng dụng; frontend dùng React function component + hook; không dùng state management library ngoài React (dùng state cục bộ + fetch).
- **Chia sẻ dữ liệu giữa các trang**: chủ yếu qua API và `sessionStorage` cho vài thứ nhỏ (bản nháp tạo đội, vai trò để redirect nhanh).
- **Đặt tên file**: backend `*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `*.schema.ts` theo từng thư mục module; frontend trang đặt theo tên nghiệp vụ tiếng Anh (ví dụ `PartnerBookingManagement.tsx`).
