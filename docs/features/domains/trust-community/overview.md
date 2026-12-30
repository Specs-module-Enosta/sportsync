# Tổng quan miền: Uy tín & Cộng đồng (`trust-community`)

## 1. Phạm vi

Các cơ chế tin cậy giữa người chơi: đánh giá sau trận (công khai + kiểm duyệt), điểm uy tín 0–100 với sự kiện & khiếu nại, và báo cáo vi phạm kèm quy trình xử lý của quản trị viên.

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| TC-01 | Đánh giá sau trận, đánh giá công khai & kiểm duyệt | Implemented | [tc-01-reviews-moderation.md](./tc-01-reviews-moderation.md) |
| TC-02 | Điểm uy tín, sự kiện & khiếu nại | Implemented | [tc-02-reputation-appeals.md](./tc-02-reputation-appeals.md) |
| TC-03 | Báo cáo vi phạm & xử lý | Implemented | [tc-03-violation-reports.md](./tc-03-violation-reports.md) |

## 3. Vai trò & điểm vào

- **Người chơi**: `/nguoi-choi/danh-gia-nguoi-choi`, `/nguoi-choi/trust-score`, `/nguoi-choi/bao-cao-vi-pham`; API `/reviews`, `/reputation`, `/reports`, và điểm uy tín hiển thị ở tổng quan/hồ sơ.
- **Quản trị viên**: `/quan-tri/danh-gia`, `/quan-tri/trust-score`, `/quan-tri/bao-cao-vi-pham`; API `/admin/reviews/:id/moderate`, `/admin/trust-score/appeals/:id/decision`, `/admin/violation-reports/:id/status`.
- Đánh giá công khai: `GET /reviews/public` không yêu cầu đăng nhập; các API còn lại yêu cầu đăng nhập + trusted origin (trừ GET).

## 4. Quy tắc chung & liên kết

- Đánh giá yêu cầu người đánh giá là thành viên của trận, trận đã bắt đầu (hiện kiểm tra qua inner join `court_bookings` → trận `MANUAL` không đánh giá được), không tự đánh giá, không trùng người nhận trong cùng trận.
- Điểm đánh giá 1–5; mức đề xuất 0–10 tùy chọn; nhận xét tối đa 1000 ký tự.
- Điểm uy tín mặc định 85, kẹp 0–100; sự kiện đánh giá đồng đội: `rating >= 4` → +2, `rating <= 2` → -3, `rating = 3` → 0; sự kiện `PEER_REVIEW` chống trùng theo `review:<id>`. Khiếu nại được chấp nhận sẽ đảo điểm bằng sự kiện `APPEAL_REVERSAL` và idempotency `appeal-<id>`.
- Báo cáo vi phạm: không thể tự báo cáo; người bị báo cáo phải tồn tại; `matchRoomId` (nếu có) phải tồn tại; mô tả 10–2000 ký tự; trạng thái `PENDING → UNDER_VERIFICATION → CLOSED` (hoặc `PENDING → CLOSED`); `CLOSED` là trạng thái cuối, không đổi lại.
- Không có notification cho một số sự kiện (ví dụ tạo đánh giá, kiểm duyệt đánh giá, báo cáo vi phạm) — xem từng tài liệu; audit chỉ ghi cho thao tác admin ở một số luồng.

## 5. Phụ thuộc & khoảng trống

- Bảng: `match_reviews`, `reputation_events`, `reputation_appeals`, `violation_reports`, `match_rooms`, `match_participants`, `match_attendance`, `admin_audit_log`.
- Phụ thuộc [Trận đấu](../matches-teams/overview.md) (thành viên/trạng thái/giờ bắt đầu), [Tài khoản](../accounts-access/overview.md), [Quản trị](../administration/overview.md).
- Hạn chế: báo cáo/đánh giá không gắn bắt buộc vào trận; chưa có notification cho người bị báo cáo/khiếu nại; danh sách admin giới hạn 100 người/đánh giá gần nhất, không phân trang; không có test trình duyệt; trận `MANUAL` bị loại khỏi một số truy vấn (đánh giá, tùy chọn báo cáo).

## 6. Tài liệu liên quan

- [Tính năng theo vai trò](../../../technical/03-tinh-nang-theo-vai-tro.md)
- [Mô hình dữ liệu](../../../technical/04-mo-hinh-du-lieu.md)
- [Kiểm thử & rủi ro](../../../technical/08-kiem-thu-chat-luong-va-rui-ro.md)
