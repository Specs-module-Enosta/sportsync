# Tài liệu kỹ thuật hệ thống SportSync

> Dành cho quản lý dự án (không cần nền tảng lập trình).
> Nội dung được tổng hợp trực tiếp từ mã nguồn hiện tại trong `apps/backend/` và `apps/frontend/` (cập nhật ngày 30/12/2026).
> Khi tài liệu và mã nguồn khác nhau, **mã nguồn là căn cứ cuối cùng**.

## Đọc gì trước?

| Thứ tự | Tài liệu | Dành cho ai / trả lời câu hỏi gì |
| --- | --- | --- |
| 1 | [01-tong-quan-he-thong.md](./01-tong-quan-he-thong.md) | Hệ thống gồm những gì, chạy ở đâu, các luồng chính diễn ra thế nào |
| 2 | [03-tinh-nang-theo-vai-tro.md](./03-tinh-nang-theo-vai-tro.md) | Hiện tại người dùng làm được những gì (theo từng vai trò) |
| 3 | [09-thuat-ngu-va-faq.md](./09-thuat-ngu-va-faq.md) | Từ điển thuật ngữ và câu hỏi thường gặp khi họp với kỹ thuật |
| 4 | [02-kien-truc-codebase.md](./02-kien-truc-codebase.md) | Code nằm ở đâu, muốn sửa tính năng X thì tìm ở đâu |
| 5 | [04-mo-hinh-du-lieu.md](./04-mo-hinh-du-lieu.md) | Dữ liệu chính được lưu gồm những gì, trạng thái đơn/đặt sân ra sao |
| 6 | [05-api-xac-thuc-va-phan-quyen.md](./05-api-xac-thuc-va-phan-quyen.md) | Cách các màn hình gọi dữ liệu, cách đăng nhập và phân quyền |
| 7 | [06-tich-hop-ben-ngoai.md](./06-tich-hop-ben-ngoai.md) | Các dịch vụ bên ngoài đang phụ thuộc và rủi ro tương ứng |
| 8 | [07-trien-khai-van-hanh-ci-cd.md](./07-trien-khai-van-hanh-ci-cd.md) | Hệ thống được đưa lên môi trường thật như thế nào, kiểm tra ở đâu |
| 9 | [08-kiem-thu-chat-luong-va-rui-ro.md](./08-kiem-thu-chat-luong-va-rui-ro.md) | Đã kiểm thử tới đâu, còn thiếu gì, rủi ro cần theo dõi |

## Tóm tắt nhanh trong 10 dòng

- **SportSync** là nền tảng web đặt sân và tìm người chơi thể thao (cầu lông, pickleball, bóng đá) tại Việt Nam (trọng tâm Đà Nẵng).
- Hệ thống có **3 vai trò tài khoản**: `PLAYER` (người chơi), `VENUE_OWNER` (chủ sân/đối tác), `ADMIN` (quản trị viên). Khách chưa đăng nhập cũng xem được một số trang công khai.
- Kiến trúc gồm 2 ứng dụng trong cùng một kho mã (**monorepo**):
  - `apps/frontend/` — giao diện web React + TypeScript + Vite + Tailwind CSS.
  - `apps/backend/` — API Hono + TypeScript, chạy được cả trên **Cloudflare Worker** (môi trường thật) và **Node.js** (chạy nội bộ/Docker).
- **Cơ sở dữ liệu**: PostgreSQL trên nền tảng **Neon** (serverless), truy cập qua Drizzle ORM; hiện có **32 bảng** trong 13 file schema theo nhóm nghiệp vụ.
- **Dịch vụ bên ngoài**: PayOS (thanh toán/QR), Firebase Cloud Messaging (thông báo đẩy), Cloudinary (ảnh sân), OpenStreetMap/Nominatim (bản đồ, địa chỉ).
- **Đăng nhập**: cookie phiên có chữ ký, hạn 7 ngày; mật khẩu băm bằng bcrypt.
- **Thanh toán**: trận đấu có cọc/quyết toán qua PayOS hoặc ví điện tử; ví điện tử nạp tiền qua PayOS; chủ sân ghi nhận thu tiền mặt/chuyển khoản thủ công cho một số loại đặt.
- **Đối soát doanh thu**: bảng kê theo nửa tháng cho chủ sân, phí dịch vụ 5%, có bước chủ sân xác nhận/khiếu nại và admin xử lý.
- **Vận hành**: CI/CD trên GitHub Actions; backend tự triển khai lên Cloudflare Worker kèm chạy migration + seed; frontend dự kiến chạy trên Vercel; có 2 cron chạy nền (mỗi phút và 00:10 giờ Việt Nam mỗi ngày).
- **Điểm yếu đã biết**: chưa có chức năng quên/đặt lại mật khẩu hoàn chỉnh, chưa có rate limit, frontend chưa có bộ test tự động, bản chạy Node không có cron nền. Xem chi tiết ở [08-kiem-thu-chat-luong-va-rui-ro.md](./08-kiem-thu-chat-luong-va-rui-ro.md).

## Quy ước trong bộ tài liệu

- Đường dẫn file ghi tương đối từ thư mục gốc của repo.
- Giờ trong hệ thống: **lưu dưới dạng UTC**, hiển thị và tính "ngày Việt Nam" theo **UTC+07:00**.
- Tiền tệ: **VND, số nguyên** (trừ một số cột lưu dạng số thập phân như `numeric` của PostgreSQL nhưng luôn là VND).
- Không có mật khẩu, khóa hay chuỗi kết nối thật nào trong bộ tài liệu này; chỉ liệt kê **tên** biến môi trường cần cấu hình.
- Từ ngữ kỹ thuật được giải thích trong [09-thuat-ngu-va-faq.md](./09-thuat-ngu-va-faq.md).
