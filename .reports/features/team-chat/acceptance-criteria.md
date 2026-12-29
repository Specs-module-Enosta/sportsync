# Acceptance Criteria: Nhắn tin trong đội (team-chat)

Giả định: thành viên hợp lệ = chủ trận (`match_rooms.host_user_id`) hoặc người có `match_participants` với `status = PAID`, hoặc `HOLD` còn hạn (`hold_expires_at` null hoặc > hiện tại).

## Quyền truy cập

- **AC1:** Given chưa đăng nhập, When gọi bất kỳ API chat nào, Then trả 401.
- **AC2:** Given người dùng không phải PLAYER, When gọi API chat, Then trả 403.
- **AC3:** Given chủ trận vừa tạo đội thành công, When mở khung chat và gửi tin, Then tin được lưu và trả về 201.
- **AC4:** Given người chơi đã tham gia đội thành công (PAID hoặc HOLD còn hạn), When mở chat, Then xem được tin nhắn của đội và gửi được tin mới.
- **AC5:** Given người chơi đang WAITLISTED, WITHDRAWN, REMOVED hoặc EXPIRED, When gọi API đọc/gửi tin của đội, Then trả 403.
- **AC6:** Given người dùng không thuộc đội, When đoán `matchId` của đội khác, Then trả 403 và không lộ tin nhắn.
- **AC7:** Given `matchId` không tồn tại hoặc sai định dạng UUID, When gọi API, Then trả 404 (UUID sai: 400/404).

## Gửi và đọc tin nhắn

- **AC8:** Given thành viên gửi tin hợp lệ, When gửi thành công, Then tin có `id`, nội dung đã trim, người gửi (id + displayName), thời gian tạo, và hiển thị với mọi thành viên khác khi họ tải lại/poll.
- **AC9:** Given nội dung rỗng, chỉ khoảng trắng, hoặc dài hơn 1000 ký tự, When gửi, Then trả 400 và không lưu tin.
- **AC10:** Given đội đang `CANCELLED` hoặc `EXPIRED`, When thành viên gửi tin mới, Then trả 409; When đọc tin cũ, Then vẫn xem được.
- **AC11:** Given có tin mới sau mốc `after`, When gọi `GET .../messages?after=`, Then chỉ trả các tin mới hơn theo thứ tự tăng dần.
- **AC12:** Given tác giả hoặc chủ trận xóa một tin, When xóa, Then tin được đánh dấu xóa mềm và người khác thấy "Tin nhắn đã bị xóa"; người khác không được xóa (403).

## Chưa đọc

- **AC13:** Given thành viên chưa mở chat và có tin nhắn mới từ người khác, When lấy chi tiết đội, Then `chat.unreadCount` > 0 và có `chat.lastMessage`.
- **AC14:** Given thành viên gọi API đánh dấu đã đọc, When lấy lại chi tiết đội, Then `unreadCount` = 0.

## Giao diện

- **AC15:** Given thành viên ở trang chi tiết đội hoặc quản lý đội, When xem các thao tác, Then có nút "Nhóm chat đội" dẫn tới trang chat của đúng đội.
- **AC16:** Given trang chat đang mở, When có tin nhắn mới từ người khác, Then tin xuất hiện trong vòng ~5–7 giây mà không cần tải lại trang.
- **AC17:** Given trang chat, When chưa có tin, đang tải, hoặc lỗi mạng, Then hiện đúng trạng thái rỗng / đang tải / lỗi kèm nút thử lại.
- **AC18:** Given người không phải thành viên mở URL chat của đội, Then trang báo không có quyền và không hiển thị tin nhắn.

## Kỹ thuật

- **AC19:** Migration là additive (chỉ tạo bảng/index mới), không sửa migration đã chạy.
- **AC20:** BE và FE pass toàn bộ check (lint, test, build, worker dry-run); API chat hoạt động trên cả Node và Cloudflare Worker.
- **AC21:** Không thêm thư viện mới; không phá vỡ các luồng đội hiện có.

## Ngoài phạm vi (MVP)

- WebSocket/SSE realtime tức thời, thông báo đẩy FCM cho từng tin nhắn, gửi ảnh/tệp, ghim tin, trả lời theo luồng, chat nhóm ngoài đội, chat 1-1.
