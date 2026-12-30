# MT-05 — Chat nhóm đội

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Trận đấu, đội & cộng tác](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | `PLAYER` (chủ đội và thành viên hiệu lực) |
| Lối vào UI | `/nguoi-choi/nhom-chat-doi` |
| API chính | `GET/POST /players/teams/:id/messages`, `DELETE /players/teams/:id/messages/:messageId`, `POST /players/teams/:id/chat/read` |
| Dữ liệu | `team_messages`, `team_chat_reads`, `match_rooms`, `match_participants` |
| Phụ thuộc ngoài | Không |

## 1. What

- Chat nhóm theo từng trận/đội: gửi tin nhắn văn bản (1–1000 ký tự sau trim), xem lịch sử theo thứ tự thời gian, xóa mềm tin nhắn của mình hoặc bất kỳ tin nhắn nào nếu là chủ đội. `[VERIFIED]`
- Đánh dấu đã đọc để tính số tin nhắn chưa đọc (`team_chat_reads`). `[VERIFIED]`
- Quyền truy cập: chủ đội luôn có quyền; thành viên chỉ khi participant mới nhất là `PAID` hoặc `HOLD` còn hạn; trận `CANCELLED`/`EXPIRED` chỉ đọc (gửi tin nhắn bị chặn). `[VERIFIED]`

## 2. Why

- Giúp đội phối hợp trực tiếp trong ứng dụng mà không cần trao đổi thông tin liên hệ cá nhân. `[INFERRED]`
- Giới hạn thành viên hiệu lực và khóa chat khi trận hủy giúp bảo vệ quyền riêng tư và tránh chat rác. `[VERIFIED]` (policy)

## 3. Who

| Vai trò | Quyền |
| --- | --- |
| `PLAYER` là chủ đội | Xem, gửi (trừ khi read-only), xóa bất kỳ tin nhắn nào, đánh dấu đã đọc |
| `PLAYER` có participant mới nhất `PAID` hoặc `HOLD` còn hạn | Xem, gửi (trừ khi read-only), xóa tin nhắn của mình, đánh dấu đã đọc |
| Người khác (`VENUE_OWNER`, `ADMIN`, người ngoài đội, HOLD hết hạn) | 403 `"Forbidden"` / `"Team chat is closed"` |

Toàn bộ route `/players/teams/*` (chat) yêu cầu `requireAuth` + `requireTrustedOrigin`; service kiểm tra `role === "PLAYER"`. `[VERIFIED]`

## 4. When

- Trong lúc trận mở/đang diễn ra để bàn kế hoạch; sau khi trận hủy/hết hạn vẫn đọc được lịch sử nhưng không gửi được. `[VERIFIED]`

## 5. UX/Usage

- `/nguoi-choi/nhom-chat-doi`: chọn đội, xem danh sách tin nhắn, ô nhập tin, nút gửi/xóa, trạng thái đã đọc; khi trận read-only hiển thị trạng thái khóa chat. `[VERIFIED]`
- Frontend **không có realtime** (không WebSocket/SSE); polling định kỳ (khoảng 5 giây theo mã frontend) để tải tin nhắn mới. `[VERIFIED]` (theo client/UI; con số polling theo mã hiện tại)

## 6. Business Rules

1. `POST /players/teams/:id/messages`: body `{ body }` chuỗi trim 1–1000 ký tự; body rỗng/chỉ khoảng trắng → 400; nội dung lưu đã trim. `[VERIFIED]`
2. Quyền đọc: chủ đội luôn được phép; thành viên nếu participant mới nhất (theo `joined_at`/thời gian tạo) có `status = PAID` hoặc `status = HOLD` với `hold_expires_at` null hoặc > now. `[VERIFIED]`
3. Trạng thái chỉ đọc (`isChatReadOnly`): trận `CANCELLED` hoặc `EXPIRED`. Người dùng vẫn đọc được tin nhắn (`canSend = false`) nhưng `POST` tin nhắn trả **409 `"Team chat is closed"`**. `[VERIFIED]`
4. `GET /players/teams/:id/messages`: query `after?` (ISO datetime) và `afterId?` UUID **phải đi cùng nhau**; nếu thiếu một trong hai → 400; `limit` nguyên 1–100, mặc định 50; kết quả sắp xếp **tăng dần** theo thời gian tạo/id; tin nhắn đã xóa mềm vẫn trả trong danh sách với `body = null` và `deletedAt` (hoặc lọc theo repository, hiển thị placeholder). `[VERIFIED]`
5. `DELETE /players/teams/:id/messages/:messageId`: chỉ người gửi hoặc chủ đội được xóa; xóa mềm (set `deleted_at`, `body = null`), không xóa vật lý; người khác → 403. `[VERIFIED]`
6. `POST /players/teams/:id/chat/read`: upsert `team_chat_reads` theo `(message_id?/match_room_id, user_id)` với thời điểm đọc mới nhất (theo repository); dùng để tính số tin chưa đọc. `[VERIFIED]`
7. Đếm tin chưa đọc: loại tin của chính người đọc và tin đã xóa mềm; so sánh thời gian đọc gần nhất (hoặc id) với tin nhắn. `[VERIFIED]`
8. Không có chỉnh sửa tin nhắn, không đính kèm file/ảnh, không reaction, không mention. `[VERIFIED]`
9. Người dùng bị khóa tài khoản không truy cập được (middleware auth). `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
sequenceDiagram
  participant U as Thành viên/Chủ đội
  participant FE as /nguoi-choi/nhom-chat-doi
  participant API as /players/teams/:id
  participant DB as team_messages/team_chat_reads
  U->>FE: Mở chat đội
  FE->>API: GET /:id/messages?limit=50
  API->>DB: Kiểm tra participant HOLD/PAID hoặc chủ đội; lấy tin tăng dần
  API-->>FE: { messages[], canSend, readOnly? }
  U->>FE: Gửi tin nhắn
  FE->>API: POST /:id/messages { body }
  API->>API: PLAYER + quyền + trận không CANCELLED/EXPIRED + body 1..1000
  API->>DB: INSERT team_messages
  API-->>FE: { message }
  U->>FE: Đánh dấu đã đọc
  FE->>API: POST /:id/chat/read
  API->>DB: UPSERT team_chat_reads
  FE->>FE: Polling định kỳ (~5s) tải tin mới (after + afterId)
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/chat/chat.routes.ts](../../../../apps/backend/src/modules/player/chat/chat.routes.ts) | Mount 4 route chat dưới `/players/teams` | `[VERIFIED]` |
| [apps/backend/src/modules/player/chat/chat.policy.ts](../../../../apps/backend/src/modules/player/chat/chat.policy.ts) | `isActiveChatMember`, `isChatReadOnly` | `[VERIFIED]` |
| [apps/backend/src/modules/player/chat/chat.schema.ts](../../../../apps/backend/src/modules/player/chat/chat.schema.ts) | Schema gửi tin, query, read | `[VERIFIED]` |
| [apps/backend/src/modules/player/chat/chat.service.ts](../../../../apps/backend/src/modules/player/chat/chat.service.ts) | Kiểm tra PLAYER, quyền truy cập, read-only, gọi repository | `[VERIFIED]` |
| [apps/backend/src/modules/player/chat/chat.repository.ts](../../../../apps/backend/src/modules/player/chat/chat.repository.ts) | Truy vấn/ghi `team_messages`, `team_chat_reads`, đếm chưa đọc | `[VERIFIED]` |
| [apps/backend/src/db/schema/player/chat.ts](../../../../apps/backend/src/db/schema/player/chat.ts) | Bảng chat & read | `[VERIFIED]` |
| [apps/frontend/src/pages/player/PlayerTeamChat.tsx](../../../../apps/frontend/src/pages/player/PlayerTeamChat.tsx) | UI chat + polling | `[VERIFIED]` |
| [apps/frontend/src/lib/chat-api.ts](../../../../apps/frontend/src/lib/chat-api.ts) | Client API chat | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `team_messages` | `id`, `match_room_id`, `sender_user_id`, `body`, `created_at`, `deleted_at` | Tin nhắn (xóa mềm) |
| `team_chat_reads` | `message_id`/`match_room_id`, `user_id`, `last_read_at` | Theo dõi đã đọc/chưa đọc |
| `match_rooms` | `id`, `status`, `host_user_id` | Quyền chủ đội & read-only |
| `match_participants` | `status`, `hold_expires_at`, `joined_at` | Xác định thành viên hiệu lực |

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /players/teams/:id/messages` | Auth + trusted origin + PLAYER | `?after=&afterId=&limit=` → `{ messages[], ... }` | 400 nếu after/afterId không đi cặp; limit 1–100 |
| `POST /players/teams/:id/messages` | Auth + trusted origin + PLAYER | `{ body }` → `201 { message }` | 400 validation; 403 quyền; 409 read-only |
| `POST /players/teams/:id/chat/read` | Auth + trusted origin + PLAYER | `{ messageId? }`/body theo schema → `{ ... }` | Upsert read |
| `DELETE /players/teams/:id/messages/:messageId` | Auth + trusted origin + PLAYER | `{}` → `{ message }` (deleted) | Chỉ sender/chủ đội |

Không tạo notification (chat không đẩy thông báo); không gọi dịch vụ ngoài. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Vai trò không phải PLAYER → 403 `"Forbidden"`. `[VERIFIED]`
- Người ngoài đội / participant WAITLISTED/CANCELLED/EXPIRED/WITHDRAWN/REMOVED / HOLD hết hạn → 403 `"Team chat is closed"` hoặc `"Forbidden"` (theo service). `[VERIFIED]`
- Trận `CANCELLED`/`EXPIRED`: đọc được, gửi bị 409 `"Team chat is closed"`. `[VERIFIED]`
- Body rỗng/toàn khoảng trắng/>1000 → 400. `[VERIFIED]`
- `after` có mà `afterId` thiếu (hoặc ngược lại) → 400. `[VERIFIED]`
- `limit` 0/>100/không nguyên → 400. `[VERIFIED]`
- Xóa tin nhắn người khác khi không phải chủ đội → 403; xóa tin nhắn đã xóa có thể trả thành công/idempotent hoặc 404 tùy repository. `[UNKNOWN]` chính xác trường hợp lần 2.
- Hai người gửi đồng thời: mỗi tin có id/thời gian riêng, thứ tự theo thời gian tạo/id. `[VERIFIED]`
- Xóa mềm body bị set null; UI hiển thị tin đã xóa (cần xử lý nullable). `[VERIFIED]`
- Người dùng mở khóa/khóa tài khoản: phiên bị chặn bởi auth. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [MT-02](./mt-02-match-discovery-join-waitlist.md) (participant HOLD/PAID), [MT-01](./mt-01-match-creation.md) (host), [MT-04](./mt-04-withdraw-cancel-refund.md) (trạng thái CANCELLED/EXPIRED), [ACC-01](../accounts-access/acc-01-authentication-sessions.md).
- Không ảnh hưởng tài chính/uy tín; dữ liệu chat không tham gia đối soát/audit admin.
- Thay đổi quy tắc participant/trạng thái trận ảnh hưởng trực tiếp quyền chat.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/team-chat.test.mjs](../../../../apps/backend/test/team-chat.test.mjs) | Quyền chat, gửi/đọc/xóa, read-only, unread | Có trong bộ 24 test |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | Trạng thái trận/thành viên | Có trong bộ 24 test |
| Đọc mã policy/service/repository | Xác minh `isActiveChatMember`, `isChatReadOnly`, query after | Đã làm |
| E2E UI chat + polling | Chưa chạy trình duyệt | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Không realtime: frontend polling; độ trễ và tải request tăng khi nhiều người chat. `[VERIFIED]`
- Không hỗ trợ đính kèm ảnh/file, reaction, chỉnh sửa, mention, thông báo push; không có moderation nội dung chat tự động. `[VERIFIED]`
- Tin nhắn đã xóa mềm vẫn chiếm chỗ trong kết quả (body null); không có API dọn lịch sử chat. `[VERIFIED]`
- Không giới hạn tần suất gửi tin (spam) ngoài giới hạn độ dài. `[VERIFIED]`
- Người dùng chỉ chat được khi còn là thành viên hiệu lực; HOLD hết hạn mất quyền dù đã từng gửi tin. `[VERIFIED]`

## 15. References

- Mã: [chat.routes.ts](../../../../apps/backend/src/modules/player/chat/chat.routes.ts), [chat.policy.ts](../../../../apps/backend/src/modules/player/chat/chat.policy.ts), [chat.service.ts](../../../../apps/backend/src/modules/player/chat/chat.service.ts), [chat.repository.ts](../../../../apps/backend/src/modules/player/chat/chat.repository.ts), [chat.schema.ts](../../../../apps/backend/src/modules/player/chat/chat.schema.ts).
- UI: [PlayerTeamChat.tsx](../../../../apps/frontend/src/pages/player/PlayerTeamChat.tsx), [chat-api.ts](../../../../apps/frontend/src/lib/chat-api.ts).
- Liên quan: [MT-01](./mt-01-match-creation.md), [MT-02](./mt-02-match-discovery-join-waitlist.md), [MT-04](./mt-04-withdraw-cancel-refund.md).
- Tài liệu: [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Quyền chat theo chủ đội / thành viên PAID / HOLD còn hạn | `chat.policy.ts`, `chat.repository.ts` | Verified | 2026-12-30 |
| Read-only khi trận CANCELLED/EXPIRED, gửi tin trả 409 | `chat.policy.ts`, `chat.service.ts` | Verified | 2026-12-30 |
| Query after+afterId bắt buộc đi cặp, limit 1–100 mặc định 50, sắp xếp tăng dần | `chat.schema.ts`, `chat.repository.ts` | Verified | 2026-12-30 |
| Xóa mềm bởi sender/chủ đội; read upsert | `chat.service.ts`, `chat.repository.ts` | Verified | 2026-12-30 |
| Không realtime, frontend polling | `PlayerTeamChat.tsx`, `chat-api.ts` | Verified | 2026-12-30 |
| Trải nghiệm chat trên trình duyệt thật | Chưa chạy E2E | Not Verified | 2026-12-30 |
