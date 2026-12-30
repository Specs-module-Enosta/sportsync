# MT-03 — Quản lý đội trưởng & điểm danh QR

## 0. Quick Overview

| Thuộc tính | Giá trị |
| --- | --- |
| Miền | [Trận đấu, đội & cộng tác](./overview.md) |
| Implementation | Implemented |
| Documentation | Documented |
| Verification | Verified |
| Người dùng chính | Đội trưởng/chủ đội, thành viên (`PLAYER`) |
| Lối vào UI | `/nguoi-choi/quan-ly-doi`, `/nguoi-choi/ma-qr-diem-danh`, `/nguoi-choi/diem-danh-qr`, `/nguoi-choi/chi-tiet-doi-cua-toi` |
| API chính | `GET /players/teams/:id`, `GET /players/teams/:id/checkin-token`, `POST /players/teams/:id/checkin` |
| Dữ liệu | `match_rooms`, `match_participants`, `match_attendance`, `court_slots`, `users` |
| Phụ thuộc ngoài | Không |

## 1. What

- Quản lý đội của tôi: xem danh sách đội (`all`/`upcoming`/`history`), chi tiết đội (thành viên, trạng thái, khoản đóng góp, quyền chủ đội), lối tắt chat/hủy/rút/waitlist. `[VERIFIED]`
- Đội trưởng/chủ đội tạo **mã QR điểm danh**: token ký HMAC `v1.<expires>.<signature>` hiệu lực 15 phút, chỉ chủ đội gọi được. `[VERIFIED]`
- Thành viên quét/nhập token để điểm danh trong cửa sổ từ **3 giờ trước** đến **24 giờ sau** giờ bắt đầu trận; hệ thống ghi `match_attendance` trạng thái `PRESENT`. `[VERIFIED]`
- Frontend hiển thị QR (payload QR) cho đội trưởng và trang nhập/quét QR cho thành viên. `[VERIFIED]`

## 2. Why

- Xác nhận người thực sự có mặt để tính tỷ lệ tham dự, điểm uy tín và hạn chế no-show. `[VERIFIED]` (attendance dùng trong lịch sử/uy tín)
- Mã QR có hạn ký HMAC tránh chia sẻ token giả mạo hoặc dùng lại lâu dài. `[VERIFIED]`

## 3. Who

| Vai trò | Quyền | Ghi chú |
| --- | --- | --- |
| Chủ đội (`host_user_id`) | Xem chi tiết đội, tạo QR token | Không cần là thành viên PAID? — chủ đội luôn có quyền quản lý trận của mình |
| Thành viên hiệu lực (`HOLD` còn hạn hoặc `PAID`) | Điểm danh bằng QR/token | Người khác → 403 |
| Người chơi không thuộc đội | Không tạo QR, không check-in | 403/404 |

Tất cả route `/players/*` yêu cầu `requireAuth` + `requireTrustedOrigin` + role `PLAYER`. `[VERIFIED]`

## 4. When

- Đội trưởng mở trang quản lý đội để tạo QR ngay trước/trong trận (token sống 15 phút, có thể tạo lại). `[VERIFIED]`
- Thành viên điểm danh từ 3 giờ trước đến 24 giờ sau `starts_at`. `[VERIFIED]`

## 5. UX/Usage

- `/nguoi-choi/quan-ly-doi`: danh sách đội người chơi tham gia, trạng thái trận, số người, lối tắt chi tiết. `[VERIFIED]`
- `/nguoi-choi/chi-tiet-doi-cua-toi`: chi tiết đội; nếu là chủ đội có nút tạo QR, quản lý thành viên/waitlist/hủy. `[VERIFIED]`
- `/nguoi-choi/ma-qr-diem-danh`: hiển thị QR từ token (kèm đếm ngược/hạn); gọi `GET /players/teams/:id/checkin-token`. `[VERIFIED]`
- `/nguoi-choi/diem-danh-qr`: nhập/quét token; gọi `POST /players/teams/:id/checkin`; thành công hiển thị trạng thái đã điểm danh (trang `/trang-thai/diem-danh-thanh-cong` minh họa). `[VERIFIED]`
- `/nguoi-choi/lich-su-ghep-tran` hiển thị tỷ lệ tham dự dựa trên dữ liệu điểm danh ([ACC-03](../accounts-access/acc-03-player-profile-skills-dashboard.md)). `[VERIFIED]`

## 6. Business Rules

1. `GET /players/teams/:id/checkin-token`: chỉ chủ đội (`host_user_id`) được tạo; token có dạng `v1.<expires>.<sig>`, ký HMAC bằng `AUTH_SECRET`, hạn **15 phút**; trả kèm thời gian hết hạn. `[VERIFIED]`
2. `POST /players/teams/:id/checkin`: token phải đúng định dạng/chữ ký/hạn; thời điểm hiện tại phải nằm trong khoảng **[startsAt − 3 giờ, startsAt + 24 giờ]**; người gọi phải có participant hiệu lực (`HOLD` còn hạn hoặc `PAID`) trong trận. `[VERIFIED]`
3. Điểm danh thành công ghi/cập nhật `match_attendance` với `attendance_status = PRESENT`, `checked_at = now` (mỗi người/trận một bản ghi, kiểm tra trùng theo unique). `[VERIFIED]`
4. Chủ đội không thể tự điểm danh thay người khác; mỗi người dùng token của chính mình trong phiên của mình. Người không phải thành viên hiệu lực → 403/400. `[VERIFIED]`
5. Token hết hạn hoặc sai chữ ký → 400/401 (lỗi nghiệp vụ); tạo token mới không làm token cũ mất hiệu lực ngay (cùng secret, chỉ khác `expires`) — chấp nhận các token còn hạn. `[VERIFIED]` (cơ chế stateless HMAC)
6. Người chơi chỉ xem chi tiết đội khi có quyền (chủ đội hoặc thành viên); trận DRAFT chỉ chủ đội thấy. `[VERIFIED]`
7. Điểm danh không thay đổi trạng thái thanh toán hay trạng thái trận. `[VERIFIED]`
8. Không có API hủy điểm danh/đánh dấu vắng thủ công cho chủ đội (chỉ ghi nhận PRESENT). `[VERIFIED]`

## 7. End-to-End Workflow

```mermaid
sequenceDiagram
  participant H as Chủ đội
  participant S as Thành viên
  participant API as /players/teams/:id
  participant DB as match_attendance
  H->>API: GET /:id/checkin-token
  API->>API: Kiểm tra chủ đội, ký HMAC v1.expires.sig (15 phút)
  API-->>H: { token, expiresAt }
  H->>S: Hiển thị QR chứa token
  S->>API: POST /:id/checkin { token }
  API->>API: Verify HMAC + hạn token + cửa sổ startsAt-3h..startsAt+24h
  API->>DB: Kiểm tra participant HOLD/PAID, upsert PRESENT
  API-->>S: { attendance: PRESENT, checkedAt }
```

## 8. Source Code Implementation

| Đường dẫn | Vai trò | Bằng chứng |
| --- | --- | --- |
| [apps/backend/src/modules/player/player/player.routes.ts](../../../../apps/backend/src/modules/player/player/player.routes.ts) | Route teams, checkin-token, checkin | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.schema.ts](../../../../apps/backend/src/modules/player/player/player.schema.ts) | Schema checkin token (nếu có) | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.service.ts](../../../../apps/backend/src/modules/player/player/player.service.ts) | Sinh/kiểm tra token, cửa sổ điểm danh, quyền chủ đội | `[VERIFIED]` |
| [apps/backend/src/modules/player/player/player.repository.ts](../../../../apps/backend/src/modules/player/player/player.repository.ts) | Kiểm tra participant, ghi/cập nhật attendance | `[VERIFIED]` |
| [apps/backend/src/db/schema/player/matches.ts](../../../../apps/backend/src/db/schema/player/matches.ts) | `match_attendance`, `match_participants`, `match_rooms` | `[VERIFIED]` |
| [apps/frontend/src/pages/player/TeamCaptainManagement.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainManagement.tsx), [TeamCaptainCheckInQrCode.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainCheckInQrCode.tsx), [PlayerQrCheckIn.tsx](../../../../apps/frontend/src/pages/player/PlayerQrCheckIn.tsx), [PlayerMyTeamDetails.tsx](../../../../apps/frontend/src/pages/player/PlayerMyTeamDetails.tsx) | UI quản lý đội/QR/điểm danh | `[VERIFIED]` |
| [apps/frontend/src/lib/qr-payload.ts](../../../../apps/frontend/src/lib/qr-payload.ts), [player-api.ts](../../../../apps/frontend/src/lib/player-api.ts) | Tạo payload QR & client API | `[VERIFIED]` |

## 9. Data Model / Information Flow

| Bảng | Trường liên quan | Vai trò |
| --- | --- | --- |
| `match_rooms` | `id`, `host_user_id`, `starts_at`, `ends_at`, `status` | Xác định chủ đội, cửa sổ điểm danh |
| `match_participants` | `match_room_id`, `user_id`, `status`, `hold_expires_at` | Điều kiện người được điểm danh |
| `match_attendance` | `match_room_id`, `user_id`, `attendance_status`, `checked_at`, `method?` | Bản ghi PRESENT |
| `users` | `id`, `display_name` | Hiển thị thành viên |

Token QR không lưu DB (stateless HMAC); chỉ có hạn và chữ ký. `[VERIFIED]`

## 10. API / Events / Integrations

| Method & đường dẫn | Auth | Request → Response | Ghi chú |
| --- | --- | --- | --- |
| `GET /players/teams?scope=all\|upcoming\|history` | Auth + trusted origin + PLAYER | `{ teams[] }` | Phân loại upcoming/history |
| `GET /players/teams/:id` | Auth + trusted origin + PLAYER | `{ team }` | 400 id; 404/403 |
| `GET /players/teams/:id/checkin-token` | Auth + trusted origin + PLAYER (chủ đội) | `{}` → `{ token, expiresAt }` | Hết hạn 15 phút |
| `POST /players/teams/:id/checkin` | Auth + trusted origin + PLAYER (thành viên) | `{ token }` → `{ attendance }` | Cửa sổ ±3h/+24h; token sai/hết hạn → 400 |

Không tạo notification/audit; không gọi dịch vụ ngoài. `[VERIFIED]`

## 11. Exceptions / Edge Cases

- Người không phải chủ đội gọi `checkin-token` → 403 (hoặc 404 nếu trận không thuộc quyền); `[VERIFIED]`
- Token sai định dạng/chữ ký/hết hạn → 400 lỗi nghiệp vụ. `[VERIFIED]`
- Điểm danh trước hơn 3 giờ hoặc sau hơn 24 giờ so với giờ bắt đầu → 400/409. `[VERIFIED]`
- Người có participant `WAITLISTED/CANCELLED/EXPIRED/REMOVED` hoặc HOLD đã hết hạn → bị từ chối (không phải thành viên hiệu lực). `[VERIFIED]`
- Điểm danh lần hai: cập nhật/giữ nguyên `PRESENT` (idempotent theo unique); không tạo bản ghi trùng. `[VERIFIED]` (theo cơ chế upsert/unique)
- Trận `starts_at` null (MANUAL có starts_at)? — trận luôn có giờ nên cửa sổ tính được; `[VERIFIED]`
- Thiếu `AUTH_SECRET` → 503 khi ký/verify token (middleware/secret). `[VERIFIED]`
- Chủ đội không nằm trong participant? — dữ liệu chuẩn luôn có HOST; nếu dữ liệu bất thường, kiểm tra vẫn theo `host_user_id`. `[VERIFIED]`

## 12. Dependencies / Impact

- Phụ thuộc [MT-01](./mt-01-match-creation.md)/[MT-02](./mt-02-match-discovery-join-waitlist.md) (trận, thành viên), [ACC-01](../accounts-access/acc-01-authentication-sessions.md) (`AUTH_SECRET`, phiên), schema `match_attendance`.
- Dữ liệu điểm danh nuôi [ACC-03](../accounts-access/acc-03-player-profile-skills-dashboard.md) (tỷ lệ tham dự) và [TC-02](../trust-community/tc-02-reputation-appeals.md) (điểm uy tín/uy tín cộng đồng).
- Token phụ thuộc thời gian server; thay đổi múi giờ/cửa sổ ảnh hưởng lớn trải nghiệm check-in.

## 13. Testing / Verification

| Kiểm thử / nguồn | Phạm vi | Trạng thái |
| --- | --- | --- |
| [apps/backend/test/matches.test.mjs](../../../../apps/backend/test/matches.test.mjs) | Luồng trận, participant, các thao tác đội | Có trong bộ 24 test |
| [apps/backend/test/player-operations.test.mjs](../../../../apps/backend/test/player-operations.test.mjs) | Teams, checkin, lịch sử/thống kê | Có trong bộ 24 test |
| [apps/backend/test/features-completion.test.mjs](../../../../apps/backend/test/features-completion.test.mjs) | Bổ sung tính năng | Có trong bộ 24 test |
| Đọc mã service/repository | Xác minh token HMAC, cửa sổ thời gian, quyền | Đã làm |
| Quét QR thật trên thiết bị + camera | Chưa chạy E2E | `[NOT VERIFIED]` |

## 14. Limitations / Future

- Không có điểm danh thủ công/đánh dấu vắng của đội trưởng; chỉ ghi `PRESENT`. `[VERIFIED]`
- Không có thông báo nhắc điểm danh tự động. `[VERIFIED]`
- Token stateless: không thu hồi từng token trước hạn (chỉ hết hạn 15 phút); nếu lộ QR trong 15 phút người khác có thể dùng nếu có phiên thành viên hợp lệ. `[INFERRED]`
- Phụ thuộc camera/quyền truy cập trình duyệt để quét QR; nhập tay là phương án thay thế nếu UI hỗ trợ. `[NOT VERIFIED]` chi tiết UI
- Không lưu lịch sử các lần tạo token; chỉ có bản ghi điểm danh cuối. `[VERIFIED]`

## 15. References

- Mã: [player.routes.ts](../../../../apps/backend/src/modules/player/player/player.routes.ts), [player.service.ts](../../../../apps/backend/src/modules/player/player/player.service.ts), [player.repository.ts](../../../../apps/backend/src/modules/player/player/player.repository.ts), [player.schema.ts](../../../../apps/backend/src/modules/player/player/player.schema.ts).
- UI: [TeamCaptainManagement.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainManagement.tsx), [TeamCaptainCheckInQrCode.tsx](../../../../apps/frontend/src/pages/player/TeamCaptainCheckInQrCode.tsx), [PlayerQrCheckIn.tsx](../../../../apps/frontend/src/pages/player/PlayerQrCheckIn.tsx), [qr-payload.ts](../../../../apps/frontend/src/lib/qr-payload.ts).
- Liên quan: [ACC-03](../accounts-access/acc-03-player-profile-skills-dashboard.md), [MT-01](./mt-01-match-creation.md), [MT-02](./mt-02-match-discovery-join-waitlist.md), [TC-02](../trust-community/tc-02-reputation-appeals.md).
- Tài liệu: [03-tinh-nang-theo-vai-tro.md](../../../technical/03-tinh-nang-theo-vai-tro.md), [04-mo-hinh-du-lieu.md](../../../technical/04-mo-hinh-du-lieu.md).

## 16. Documentation Verification

| Tuyên bố | Bằng chứng | Trạng thái | Ngày rà soát |
| --- | --- | --- | --- |
| Token QR HMAC 15 phút, chỉ chủ đội tạo | `player.service.ts`, `player.routes.ts` | Verified | 2026-12-30 |
| Cửa sổ điểm danh [startsAt−3h, startsAt+24h], chỉ HOLD/PAID | `player.service.ts`, `player.repository.ts` | Verified | 2026-12-30 |
| Điểm danh ghi `match_attendance` PRESENT | schema `matches.ts`, `player.repository.ts` | Verified | 2026-12-30 |
| Quét QR thật trên thiết bị | Chưa chạy E2E | Not Verified | 2026-12-30 |
