# 08. Kiểm thử, chất lượng và rủi ro

## 1. Hiện có những kiểm thử nào?

### 1.1 Backend — 24 file test tự động

Chạy bằng lệnh ở thư mục gốc: `npm test` (hoặc trong `apps/backend`). Cơ chế: biên dịch TypeScript sang `dist/` rồi chạy `node --test test/*.test.mjs`. Không cần database thật; test dùng dữ liệu giả lập (fake DB/adapter) hoặc kiểm tra hàm thuần.

| File test | Khu vực được kiểm tra |
| --- | --- |
| `app.test.mjs` | Ứng dụng Hono cơ bản: health, 404, lỗi, chạy trên cả Node & Worker |
| `account-venue-completion.test.mjs` | Đăng ký tài khoản, username/SĐT, giờ mở cửa, tạo sân ban đầu |
| `users-profile-baseline-migration.test.mjs` | Migration hồ sơ người dùng |
| `player-profile.test.mjs` | Hồ sơ, kỹ năng người chơi |
| `player-operations.test.mjs` | Danh sách chờ, điểm danh QR, SOS, lịch sử |
| `courts.test.mjs`, `court-schedule-unit.test.mjs` | Sân, lịch tuần, slot, giá, khoá slot |
| `venue-location.test.mjs` | Toạ độ, geocode, Plus Code |
| `venue-images.test.mjs` | Upload/xoá ảnh Cloudinary |
| `venue-approval.test.mjs`, `venue-close.test.mjs` | Duyệt/đình chỉ/đóng mở sân |
| `matches.test.mjs` | Tạo trận, tham gia, thanh toán, huỷ, hoàn tiền |
| `slot-lock.test.mjs` | Chống trùng slot khi đặt đồng thời |
| `direct-venue-booking.test.mjs` | Đặt sân trực tiếp |
| `guest-booking.test.mjs` | Luồng khách cũ (còn mã, không còn route) |
| `owner-booking-lifecycle.test.mjs` | Chủ sân duyệt/từ chối, thu tiền, huỷ booking |
| `revenue-reconciliation.test.mjs` | Bảng kê doanh thu, xác nhận/khiếu nại/xử lý |
| `team-chat.test.mjs` | Chat nhóm, đã đọc, xoá mềm |
| `notifications.service.test.mjs` | Tạo/đọc thông báo, chống trùng |
| `admin-operations.test.mjs` | Khoá người chơi, ẩn đội, đối soát, cài đặt, bảo trì, broadcast, audit log |
| `features-completion.test.mjs` | Các bổ sung tính năng tổng hợp |
| `public-venues.test.mjs`, `public-sports.test.mjs`, `public-discovery.test.mjs` | API công khai |

Ngoài ra `apps/backend/test-local/account-venue.integration.mjs` là test tích hợp cần DB thật, **không chạy trong `npm test`** và không có trong CI.

Cách chạy 1 file test:

```powershell
cd apps/backend
npm run build
node --test test/matches.test.mjs
```

### 1.2 Frontend — chưa có test tự động

- Không có thư viện test (Vitest/Jest/Playwright...) trong `package.json`.
- Chất lượng frontend hiện dựa vào: `npm run typecheck` (TypeScript), `npm run lint` (ESLint), `npm run build` (Vite).
- Bước `npm run test:ci --if-present` trong CI sẽ không làm gì cho đến khi có script test.
- Không có test giao diện (E2E), test responsive, test accessibility hay test hiệu năng.

### 1.3 Các cổng kiểm tra tự động (CI) đang bảo vệ gì?

| Cổng | Chặn được gì |
| --- | --- |
| Backend lint + 24 file test + build | Lỗi kiểu, logic nghiệp vụ chính, lỗi biên dịch |
| Migration chạy thử trên PostgreSQL 18 | SQL sai cú pháp, migration không áp dụng được từ đầu |
| Grep câu lệnh phá dữ liệu | `DROP TABLE`, `TRUNCATE`, `DELETE FROM`, `ALTER TABLE ... DROP COLUMN` ở **file `.sql` cấp 1** trong thư mục migrations |
| Wrangler dry-run | Bundle Worker không build được |
| Frontend typecheck + lint + build | Lỗi kiểu, lỗi lint, lỗi build |
| Smoke test `/health/ready` sau deploy | Worker không khởi động hoặc không kết nối được DB |
| Không có | Test E2E, test thanh toán thật với PayOS sandbox, test tải, kiểm tra bảo mật tự động |

## 2. Những điểm cần lưu ý / rủi ro

Xếp theo mức độ với góc nhìn quản lý dự án:

### 2.1 Mức cao — nên xử lý sớm

| # | Vấn đề | Bằng chứng trong mã nguồn | Hệ quả | Gợi ý |
| --- | --- | --- | --- | --- |
| 1 | **Seed tự chạy khi deploy production** | `ci.yml` bước `Seed database accounts` chạy `npm run db:seed`; `accounts.ts` dùng `onConflictDoUpdate` đặt lại `passwordHash`, `role`, `status = Active`; player mẫu được đặt lại số dư ví 10.000.000 VND; `venues.ts` đặt lại sân mẫu `ACTIVE`, xoá đình chỉ | 3 tài khoản mẫu (gồm ADMIN) luôn tồn tại với mật khẩu cố định đã ghi trong repo; người biết mật khẩu mẫu có thể đăng nhập admin production sau mỗi lần deploy; sân mẫu bị đình chỉ sẽ tự hoạt động lại; số dư ví mẫu bị reset | Tách seed theo môi trường: production chỉ seed `sports` (và cấu hình cần thiết), không seed accounts/venues; hoặc bỏ bước seed khỏi deploy |
| 2 | **Chưa có quên/đặt lại mật khẩu** | 2 trang `/quen-mat-khau`, `/dat-lai-mat-khau` có giao diện nhưng backend không có API/OTP/SMS; README gốc ghi "SMS password recovery is deferred" | Người dùng quên mật khẩu không tự khôi phục được; phải liên hệ admin | Hoàn thiện luồng OTP SMS/email hoặc nêu rõ kênh hỗ trợ tạm thời |
| 3 | **Không có giới hạn tần suất (rate limit)** | Tìm trong toàn bộ backend không có cơ chế rate limit, CAPTCHA hay khoá tạm sau nhiều lần sai | Có thể bị dò mật khẩu, spam đăng ký, spam báo cáo, lạm dụng API công khai/geocode | Bổ sung rate limit ở Cloudflare (WAF/Rules) hoặc middleware |
| 4 | **Bản Node không có cron** | Chỉ `src/worker.ts` có `scheduled`; `src/server.ts` không chạy tác vụ nền | Nếu vận hành bằng Node/Docker (không phải Cloudflare Worker) thì trận không tự chốt, push không gửi, slot không tự sinh | Ghi rõ Worker là môi trường production bắt buộc, hoặc bổ sung scheduler cho Node |

### 2.2 Mức trung bình

| # | Vấn đề | Bằng chứng | Hệ quả | Gợi ý |
| --- | --- | --- | --- | --- |
| 5 | **Kiểm tra migration phá hoại chỉ quét file cấp 1** | `ci.yml`: `grep ... src/db/migrations/*.sql`; 9/10 migration hiện nằm trong thư mục con `player/`, `system/`, `venue/` | Một migration xoá dữ liệu đặt trong thư mục con sẽ lọt qua cổng kiểm tra | Đổi mẫu grep thành `src/db/migrations/**/*.sql` hoặc quét đệ quy |
| 6 | **Frontend không có test tự động** | `apps/frontend/package.json` không có test runner; CI chỉ build/lint/typecheck | Lỗi giao diện/logic phía web chỉ phát hiện khi người dùng gặp | Thêm Vitest cho logic/component chính, Playwright cho luồng đặt sân/thanh toán |
| 7 | **Thanh toán phụ thuộc webhook PayOS; đồng bộ dự phòng là "lười"** | Webhook `/payments/payos/webhook`; đồng bộ khi mở ví/trận; lệch dữ liệu → `NEEDS_RECONCILIATION` không tự cộng tiền | Nếu webhook chưa tới, tiền chỉ được ghi nhận khi người dùng quay lại trang có kiểm tra; trường hợp lệch cần admin xử lý tay | Cấu hình webhook đúng, bổ sung cron đối soát hoặc hướng dẫn admin rõ ràng |
| 8 | **Hoàn tiền chỉ vào ví nội bộ** | `match_refunds`/logic hoàn tiền cộng lại `wallets`; không có API chi trả ngân hàng | Người dùng muốn nhận tiền mặt phải làm việc ngoài hệ thống | Truyền thông rõ chính sách; nếu cần rút tiền thì phải xây thêm module payout |
| 9 | **Không có logging tập trung / cảnh báo** | Lỗi chỉ `console.error`; không có Sentry/monitoring; cron lỗi chỉ ghi log | Sự cố có thể không được phát hiện ngay | Dùng Cloudflare Logpush/Workers Analytics + cảnh báo lỗi |
| 10 | **Bảng kê doanh thu chưa gắn với chuyển tiền thật** | Xác nhận bảng kê không tạo giao dịch tiền; `service_fee_rate_bps = 500` (5%); xác nhận chỉ đổi trạng thái | Đối soát là quy trình xác nhận số liệu, không phải thu tiền tự động | Làm rõ quy trình thu phí/thu tiền ngoài hệ thống |
| 11 | **Giới hạn danh sách cứng 100 bản ghi, ít phân trang** | Nhiều truy vấn `.limit(100)`; chỉ thông báo/chat có cursor | Khi dữ liệu lớn, người dùng không xem được hết danh sách (ví dụ lịch sử giao dịch chỉ 100 gần nhất) | Thêm phân trang chuẩn cho các danh sách chính |
| 12 | **Chức năng cũ còn mã nhưng không dùng / màn hình minh hoạ** | `createGuestBooking` không gắn route; `pages/states/*` có màn hình trạng thái dùng lại trang khác; trạng thái `PENDING_REVIEW` chỉ còn với dữ liệu cũ (sân mới tự `ACTIVE`) | Dễ hiểu nhầm khi đọc tài liệu/báo cáo so với giao diện thực tế | Dọn mã chết khi có dịp; đánh dấu rõ trong tài liệu |
| 13 | **Hiệu năng/cơ sở dữ liệu** | `withDb()` tạo Pool mới mỗi lần gọi rồi đóng; mỗi request có thể gọi `withDb()` nhiều lần (ví dụ trong `dispatchPendingNotifications` mỗi thông báo/thiết bị một lần) | Tăng độ trễ, tốn kết nối Neon khi tải cao | Cân nhắc tái sử dụng kết nối theo request hoặc gộp truy vấn |
| 14 | **Không có API đổi mật khẩu bắt buộc / 2FA / đăng nhập mạng xã hội** | Chỉ có mật khẩu + cookie phiên; không có 2FA | Rủi ro chiếm tài khoản nếu lộ mật khẩu | Nếu cần, bổ sung 2FA cho ADMIN/đối tác |
| 15 | **Môi trường phụ thuộc dịch vụ công cộng miễn phí** | Nominatim/OSM fair-use; geocode tối đa 1 lần/request, giới hạn 1 request/giây | Tải lớn hoặc bị chặn IP sẽ làm chậm/không có toạ độ | Chuyển sang nhà cung cấp bản đồ trả phí khi tăng trưởng |
| 16 | **Tài liệu/trang pháp lý cần rà soát trước khi công khai** | README gốc: "Review their content before public release" cho điều khoản sử dụng, chính sách bảo mật | Rủi ro pháp lý nếu nội dung chưa chuẩn | Nhờ người có chuyên môn rà soát |

### 2.3 Mức thấp / cần biết

- **Email không bắt buộc**: tài khoản mới bắt buộc `username` + số điện thoại VN, email tuỳ chọn; đăng nhập nhận username/email/số điện thoại. Tài khoản cũ có thể chưa có `username`.
- **Trạng thái viết hoa không đồng nhất**: seed tạo `status = "Active"`, code mới dùng `ACTIVE`; backend chấp nhận cả hai. Khi viết báo cáo/query thủ công cần lưu ý.
- **Một số ràng buộc nghiệp vụ nằm trong code chứ không ở DB**: ví dụ trạng thái, quy tắc cutoff, làm tròn phí 5% — sửa DB thủ công có thể làm lệch logic.
- **Cấu hình CORS đơn origin**: `wrangler.jsonc` cố định 1 origin cho mỗi môi trường. Nếu đổi domain frontend phải sửa file này và deploy lại; các deployment preview của Vercel vẫn được rewrite `/api` về staging Worker (nên gọi qua `/api` sẽ cùng origin), nhưng nếu gọi trực tiếp URL Worker sẽ bị CORS chặn.
- **Không có kênh chat realtime**: trang chat nhóm tự làm mới danh sách tin nhắn theo chu kỳ 5 giây (`PlayerTeamChat.tsx`), không dùng WebSocket.
- **Thông báo đẩy không tức thời 100%**: thông báo trong app xuất hiện ngay sau khi API trả về; push được gửi ngay ở một số controller hoặc muộn nhất khoảng 1 phút nhờ cron (xử lý tối đa 50 thông báo/lần).
- **Màn hình quên/đặt lại mật khẩu** và một số màn hình trạng thái ở `pages/states` chỉ là giao diện/minh hoạ, chưa nối nghiệp vụ thật.
- **Không có quy trình xoá tài khoản/dữ liệu cá nhân** (GDPR-like) trong mã nguồn; admin chỉ khoá tài khoản.

## 3. Những điều chưa xác minh (cần hỏi đội kỹ thuật hoặc kiểm tra dashboard)

- Các bí mật thật đã được đặt đủ cho cả `staging` và `production` chưa (đặc biệt `AUTH_SECRET`, PayOS, Firebase, Cloudinary).
- URL webhook PayOS thực tế đã đăng ký trỏ đúng Worker chưa.
- Cấu hình Vercel thực tế đang dùng `Root Directory = apps/frontend` hay gốc repo, có gắn nhánh `develop`/`staging` đúng không.
- Số liệu vận hành thực tế: lưu lượng, số người dùng, độ trễ, chi phí Neon/Cloudflare/Vercel, hạn mức gói dịch vụ.
- Neon có bật tự động backup/PITR không, và quy trình khôi phục dữ liệu khi sự cố là gì.
- Tài khoản mẫu đã bị đổi mật khẩu trên production chưa (lưu ý mỗi lần deploy seed lại sẽ đặt lại).
- Nội dung các trang điều khoản/chính sách đã được rà soát pháp lý chưa.
- Có kế hoạch thêm test frontend/E2E/đăng nhập 2 lớp không.

Xem thêm bảng thuật ngữ và câu hỏi thường gặp: [09-thuat-ngu-va-faq.md](./09-thuat-ngu-va-faq.md).
