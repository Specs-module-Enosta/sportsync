# Plan: Nhắn tin trong đội (team chat)

- **Loại:** Feature · **Scope:** Full-stack (BE + FE)
- **Slug:** `team-chat`
- **Ngày:** 2026-12-29
- **Trạng thái:** Kế hoạch (chưa code, chưa tạo branch, chưa tạo migration)

## 1. Bối cảnh hiện tại

- "Đội" là một dòng `match_rooms`. Chủ trận = `match_rooms.host_user_id`.
- Người tham gia = `match_participants`: `HOLD`, `PAID` (đang tham gia), `WAITLISTED` (chờ), `WITHDRAWN`/`REMOVED`/`EXPIRED` (đã rời).
- Trạng thái đội: `DRAFT` (mới tạo, chủ trận chưa cọc) → `OPEN` → `CONFIRMED` / `PENDING_SETTLEMENT` / `CANCELLED` / `CLOSED` / `EXPIRED`.
- Chưa có bảng hay module chat nào. Backend dùng Hono + Drizzle + Neon, chạy cả Node và Cloudflare Worker. Không có WebSocket/Durable Objects. Đã có sẵn `notifications` + FCM để gửi thông báo đẩy.
- FE có các trang đội: `/nguoi-choi/doi-cua-toi`, `/nguoi-choi/chi-tiet-doi-cua-toi?matchId=`, `/nguoi-choi/quan-ly-doi?matchId=`.

## 2. Quyết định thiết kế (đề xuất)

| Vấn đề | Đề xuất |
|---|---|
| Ai được vào chat | Chủ trận (luôn được) + người có `match_participants.status = PAID`, hoặc `HOLD` còn hạn (`hold_expires_at` null hoặc > hiện tại). Đúng bằng danh sách "Người tham gia" đang hiển thị. `WAITLISTED`/`WITHDRAWN`/`REMOVED`/`EXPIRED` bị 403. |
| Khi nào chat mở | Mở ngay khi đội được tạo (chủ trận chat được ngay). Đội `CANCELLED`/`EXPIRED`: chỉ đọc, không gửi mới. |
| Realtime | Polling `GET .../messages?after=` mỗi 5 giây khi tab đang mở và đang hiển thị (dừng khi ẩn tab/rời trang). Không dùng WebSocket/SSE/Firestore ở MVP. |
| Thông báo | Không gửi FCM cho từng tin nhắn ở MVP. Chỉ hiện badge số tin chưa đọc trên nút "Nhóm chat đội". |
| Nội dung | Chỉ văn bản thuần, trim, 1–1000 ký tự. Không gửi ảnh/file. |
| Xóa tin | Mềm (`deleted_at`): tác giả hoặc chủ trận được xóa; khi hiển thị ghi "Tin nhắn đã bị xóa". |
| Bảo mật | `requireAuth` + role `PLAYER` + `requireTrustedOrigin` (đã có sẵn trên router). Kiểm tra quyền thành viên ở mọi request, kể cả đọc. Không trả dữ liệu cho người ngoài đội. |

## 3. Database (migration additive)

Tạo file schema mới `src/db/schema/chat.ts` (export trong `index.ts`), gồm:

1. `team_messages`
   - `id uuid pk default random`
   - `match_room_id uuid not null references match_rooms(id)`
   - `sender_user_id uuid not null references users(id)`
   - `body text not null`
   - `created_at timestamptz not null default now()`
   - `deleted_at timestamptz`
   - Index: `(match_room_id, created_at)` để lấy tin theo đội.
2. `team_chat_reads`
   - `id uuid pk default random`
   - `match_room_id uuid not null references match_rooms(id)`
   - `user_id uuid not null references users(id)`
   - `last_read_at timestamptz not null default now()`
   - Unique index: `(match_room_id, user_id)`.

Migration sinh bằng `npm run db:generate` (không tự chạy `db:migrate` khi chưa được duyệt).

## 4. Backend API (mở rộng module `player`, mount tại `/players`)

| Method | Path | Mục đích |
|---|---|---|
| GET | `/players/teams/:id/messages?after=<ISO>&limit=50` | Lấy tin nhắn (tăng dần theo `created_at, id`). `after` để polling chỉ lấy tin mới. Trả `{ messages, hasMore }`. |
| POST | `/players/teams/:id/messages` | Gửi tin. Body `{ body }` (Zod: trim, 1–1000). Trả `{ message }`. 409 nếu đội hủy/hết hạn. 403 nếu không phải thành viên. |
| POST | `/players/teams/:id/chat/read` | Đánh dấu đã đọc (upsert `last_read_at = now()`). |
| DELETE | `/players/teams/:id/messages/:messageId` | Xóa mềm. Chỉ tác giả hoặc chủ trận. |
| GET | `/players/teams/:id` (mở rộng) | Thêm `chat: { unreadCount, lastMessage }` để hiện badge và preview. |

- Lớp: `player.routes.ts` → `player.controller.ts` → `player.service.ts` (kiểm tra role + quyền thành viên) → `player.repository.ts` (hoặc module `chat` riêng). Đề xuất tách module `chat` (`src/modules/chat/`) với đủ 4 lớp để không phình `player.repository.ts` (đang 700+ dòng).
- Kiểm tra thành viên dùng chung một hàm `assertTeamChatAccess(db, roomId, userId)`:
  1. Đội không tồn tại → 404.
  2. `host_user_id = userId` → được.
  3. Có bản ghi `match_participants` với `status = PAID` hoặc (`HOLD` và còn hạn) → được.
  4. Còn lại → 403.
- Tin nhắn trả về: `{ id, body, sender: { id, displayName }, createdAt, deletedAt, mine }`.
- Không thêm dependency mới.

## 5. Frontend

- `src/lib/chat-api.ts`: `getTeamMessages`, `sendTeamMessage`, `markTeamChatRead`, `deleteTeamMessage`; dùng `VITE_API_URL` + `credentials: "include"` như các file `*-api.ts` khác.
- Trang mới `src/pages/player/PlayerTeamChat.tsx`, route `/nguoi-choi/nhom-chat-doi?matchId=<id>` (đăng ký trong `pages/player/routes.ts`, dùng `AppHeader mode="player"`).
  - Header: tên đội, môn, giờ, nút quay lại chi tiết đội.
  - Danh sách tin (tin của mình căn phải, người khác căn trái, có tên + giờ), tự cuộn xuống tin mới nhất.
  - Ô nhập + nút Gửi, Enter để gửi, chặn gửi rỗng, disable khi đang gửi hoặc đội đã hủy.
  - Trạng thái: loading, rỗng ("Chưa có tin nhắn. Hãy bắt đầu trò chuyện."), lỗi + thử lại, không có quyền (403).
  - Polling 5 giây, dừng khi tab ẩn hoặc unmount; không gọi `setState` đồng bộ trong `useEffect` (theo luật React 19 của repo).
- Lối vào chat:
  - `TeamCaptainManagement.tsx`: nút "Nhóm chat đội" trong khối thao tác.
  - `Payment.tsx` (chế độ `detail` — trang chi tiết đội của người chơi): nút "Nhóm chat đội".
  - `PlayerMyTeams.tsx`: hiện badge chưa đọc nếu có (từ dữ liệu đội trả về).

## 6. Kiểm thử & xác minh

- BE: thêm `test/team-chat.test.mjs` (có DB hoặc mock theo pattern test hiện có): 401 chưa đăng nhập, 403 người ngoài/chờ/đã rời, 200 chủ trận & thành viên PAID/HOLD, validate body, 409 đội hủy, xóa mềm.
- Chạy: BE `npm run lint`, `npm test`, `npm run build`, `wrangler deploy --dry-run --env staging`; FE `npm run typecheck`, `npm run lint`, `npm run build`.
- Ghi báo cáo `.reports/features/team-chat/report.md` + report repo-local theo skill.

## 7. Việc cần người dùng xác nhận trước khi code

1. `HOLD` (giữ chỗ, chưa cọc/thanh toán) có vào chat được không? (đề xuất: có)
2. Đội đã kết thúc trận hoặc bị hủy thì xử lý thế nào? (đề xuất: hủy → chỉ đọc; đã kết thúc → vẫn xem và gửi được, hoặc chỉ đọc — cần chọn)
3. Chấp nhận polling 5 giây thay vì realtime WebSocket? (đề xuất: có)
4. Có cần gửi thông báo đẩy/FCM khi có tin nhắn mới? (đề xuất: không ở MVP)
5. Có cần gửi ảnh/đính kèm hoặc xóa tin nhắn không? (đề xuất: chỉ chữ; xóa mềm cho tác giả/chủ trận)
