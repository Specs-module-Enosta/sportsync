# Report: Nhắn tin trong đội (team-chat)

- **Type:** Feature
- **Scope:** Full-stack (BE + FE)
- **Branch(es):** `feat/team-chat` (base: current HEAD of `feat/wallet-payment`, which is ahead of `develop` and contains the latest merged staging work)
- **Slug:** `team-chat`
- **Date:** 2026-12-29
- **Status:** Done
- **Report path:** `.reports/features/team-chat/report.md`

## Summary

Đã thêm khung chat riêng cho từng đội. Chủ trận và người chơi đã tham gia thành công (`PAID` hoặc `HOLD` còn hạn) xem và gửi tin nhắn; người ở danh sách chờ, đã rút, bị xóa hoặc hết hạn nhận 403. Dữ liệu lưu trong hai bảng mới qua migration additive; FE dùng polling 5 giây khi tab đang mở. Chưa chạy `db:migrate`.

## Acceptance Criteria

| # | Acceptance Criterion | Status | Notes |
|---|---|---|---|
| AC1 | Gọi API chat khi chưa đăng nhập trả 401 | Done | `requireAuth` trên router chat; test route auth |
| AC2 | Người dùng không phải PLAYER nhận 403 | Done | `assertPlayer`; test role |
| AC3 | Chủ trận tạo đội xong mở chat và gửi tin được (201) | Done (code) | Kiểm tra bằng test policy/route; chưa chạy với DB thật |
| AC4 | Người đã tham gia thành công (`PAID`/`HOLD` còn hạn) xem và gửi được | Done (code) | `isActiveChatMember`; test policy |
| AC5 | `WAITLISTED`/`WITHDRAWN`/`REMOVED`/`EXPIRED` nhận 403 | Done | Test policy |
| AC6 | Người ngoài đội đoán `matchId` nhận 403, không lộ tin | Done | `assertTeamChatAccess` |
| AC7 | `matchId` sai định dạng trả 400; không tồn tại trả 404 | Done | Schema UUID; 404 từ service |
| AC8 | Tin gửi thành công có id, nội dung trim, người gửi, thời gian; người khác thấy khi poll | Done | Test schema; FE merge theo id |
| AC9 | Nội dung rỗng, chỉ khoảng trắng hoặc >1000 ký tự trả 400 | Done | Test schema |
| AC10 | Đội `CANCELLED`/`EXPIRED`: gửi mới trả 409, vẫn đọc được tin cũ | Done | `isChatReadOnly`; test policy; FE khóa ô gửi |
| AC11 | `GET .../messages?after=` chỉ trả tin mới hơn theo thứ tự tăng dần | Done | Cursor `(createdAt, id)` |
| AC12 | Tác giả hoặc chủ trận xóa mềm; người khác nhận 403 | Done | `deleteMessage`; FE hiện "Tin nhắn đã bị xóa" |
| AC13 | Chi tiết đội có `chat.unreadCount` và `chat.lastMessage` | Done | `GET /players/teams/:id` |
| AC14 | Đánh dấu đã đọc thì `unreadCount` = 0 | Done | `POST .../chat/read` |
| AC15 | Chi tiết đội và quản lý đội có nút "Nhóm chat đội" | Done (code) | Thêm ở `Payment.tsx`, `PlayerMyTeams.tsx`; ở `TeamCaptainManagement.tsx` là khung chat nhỏ dưới thẻ đội trưởng, có nút mở trang chat |
| AC16 | Tin mới xuất hiện trong ~5–7 giây khi tab mở | Done (code) | Polling 5 giây, tạm dừng khi tab ẩn |
| AC17 | Trạng thái rỗng/đang tải/lỗi có nút thử lại | Done (code) | `PlayerStates` |
| AC18 | Người ngoài đội mở URL chat thấy báo không có quyền | Done (code) | Xử lý 403 từ API |
| AC19 | Migration additive, không sửa migration cũ | Done | `0003_brief_fat_cobra.sql`; test migration |
| AC20 | BE/FE pass check; chạy trên Node và Worker | Done | BE lint/test/build/wrangler dry-run; FE typecheck/lint/build |
| AC21 | Không thêm thư viện mới; không phá luồng cũ | Done | Không sửa `package.json`/lockfile |

## Implementation Status

- **Overall:** Done
- **BE checks (`npm run lint`, `npm test`, `npm run build`, `wrangler --dry-run`):** Pass (167 tests, 0 failed)
- **FE checks (`npm run typecheck`, `npm run lint`, `npm run build`):** Pass
- **Unimplemented / partial ACs:** Không có. Chưa kiểm thử thủ công với DB thật hoặc trình duyệt (xem Open Items).
- **Deviations from plan:** Tạo branch `feat/team-chat` từ HEAD hiện tại (`feat/wallet-payment`, đã đi trước `develop` và chứa các thay đổi staging mới nhất) thay vì trực tiếp từ `develop`. Ngoài ra bổ sung `chatUnreadCount` vào `GET /players/teams` để hiện badge ở danh sách đội.

## File Changes

| Repo | Status | File | Description |
|---|---|---|---|
| BE | A | `apps/backend/src/db/schema/chat.ts` | Bảng `team_messages`, `team_chat_reads` |
| BE | M | `apps/backend/src/db/schema/index.ts` | Export schema và relations chat |
| BE | A | `apps/backend/src/db/migrations/0003_brief_fat_cobra.sql` + meta | Migration additive |
| BE | A | `apps/backend/src/modules/chat/chat.policy.ts` | Quy tắc thành viên hợp lệ và đội chỉ đọc |
| BE | A | `apps/backend/src/modules/chat/chat.schema.ts` | Zod schema cho chat |
| BE | A | `apps/backend/src/modules/chat/chat.repository.ts` | Truy vấn chat, đếm chưa đọc |
| BE | A | `apps/backend/src/modules/chat/chat.service.ts` | Nghiệp vụ chat, phân quyền |
| BE | A | `apps/backend/src/modules/chat/chat.controller.ts`, `chat.routes.ts` | API chat |
| BE | M | `apps/backend/src/app.ts` | Mount router chat trước router player |
| BE | M | `apps/backend/src/modules/player/player.repository.ts` | Thêm dữ liệu chat vào đội và chi tiết đội |
| BE | A | `apps/backend/test/team-chat.test.mjs` | Test schema, policy, role, auth, migration |
| BE | M | `apps/backend/test/users-profile-baseline-migration.test.mjs` | Cập nhật kỳ vọng journal/snapshot có migration 0003 |
| BE | A | `apps/backend/reports/tasks/2026-12-29-team-chat.md` | Báo cáo task BE |
| FE | A | `apps/frontend/src/lib/chat-api.ts` | Client API chat |
| FE | M | `apps/frontend/src/lib/player-api.ts` | Kiểu dữ liệu chat cho đội |
| FE | A | `apps/frontend/src/pages/player/PlayerTeamChat.tsx` | Trang nhóm chat đội |
| FE | M | `apps/frontend/src/pages/player/routes.ts` | Đăng ký route `/nguoi-choi/nhom-chat-doi` |
| FE | M | `apps/frontend/src/pages/player/PlayerMyTeams.tsx` | Badge chưa đọc và nút chat |
| FE | M | `apps/frontend/src/pages/player/TeamCaptainManagement.tsx` | Nút "Nhóm chat đội" |
| FE | M | `apps/frontend/src/pages/public/Payment.tsx` | Liên kết chat ở trang chi tiết đội |
| FE | A | `apps/frontend/reports/tasks/2026-12-29-team-chat.md` | Báo cáo task FE |

## Review Results

- **Verdict:** Approve
- **AC satisfaction:** AC1–AC21 Done (AC3, AC4, AC15–AC18 xác nhận bằng code/test, chưa xem trực tiếp trên trình duyệt/DB thật)

### Findings

**Critical**
- Không có.

**High**
- Không có.

**Medium**
- Không có.

**Low / Nitpicks**
- `apps/frontend/src/pages/player/PlayerTeamChat.tsx`: lỗi 403 khi gửi tin sẽ chuyển trang sang trạng thái không có quyền; chấp nhận được vì quyền thành viên có thể thay đổi khi rút lui.

## Testing Results

### Unit / Build / Bundle Checks
- Backend `npm run lint` -> Pass
- Backend `npm run build` -> Pass
- Backend `npm test` -> Pass (167/167)
- Backend `npx wrangler deploy --dry-run --env staging` -> Pass
- Frontend `npm run typecheck` -> Pass (sau khi cài `leaflet`/`@types/leaflet` cục bộ bằng `--no-save` vì `node_modules` thiếu hai gói này; không đổi `package.json`/lockfile)
- Frontend `npm run lint` -> Pass
- Frontend `npm run build` -> Pass

### API / Integration Checks (if applicable)
| Endpoint | Method | Expected | Actual | Result |
|---|---|---|---|---|
| `/players/teams/:id/messages` | GET | 401 khi chưa đăng nhập | 401 | Pass |
| `/players/teams/:id/messages` | POST | 401 khi chưa đăng nhập | 401 | Pass |
| `/players/teams/:id/chat/read` | POST | 401 khi chưa đăng nhập | 401 | Pass |
| `/players/teams/:id/messages/:messageId` | DELETE | 401 khi chưa đăng nhập | 401 | Pass |
| Toàn bộ API chat | — | 503 khi thiếu `AUTH_SECRET` | 503 | Pass |

## Open Items / Follow-ups

- **Migration:** chưa chạy `npm run db:migrate`; cần người dùng duyệt trước khi áp migration `0003_brief_fat_cobra.sql` lên DB.
- **Kiểm thử thủ công:** chưa chạy app với DB thật và chưa xem UI trên trình duyệt; nên thử gửi/nhận giữa hai tài khoản, badge chưa đọc, đội đã hủy và trạng thái không có quyền.
- **Ghi chú:** chưa commit/push; các thư mục `.reports/` đang untracked theo quy ước hiện có.
