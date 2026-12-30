# Tổng quan miền: Khám phá sân & Đặt sân trực tiếp (`venue-discovery`)

## 1. Phạm vi

Các hành vi công khai để tìm sân, xem bản đồ, xem khung giờ còn trống, đặt sân trực tiếp, khám phá đội đang mở và tin SOS. Đây là phễu thu hút người dùng trước khi đăng nhập, sau đó chuyển sang luồng người chơi/chủ sân.

## 2. Tính năng trong miền

| ID | Tính năng | Implementation | Tài liệu |
| --- | --- | --- | --- |
| VD-01 | Khám phá sân công khai, bản đồ & khung giờ | Implemented | [vd-01-public-venue-map-slots.md](./vd-01-public-venue-map-slots.md) |
| VD-02 | Đặt sân trực tiếp & trạng thái đặt sân | Partially Implemented | [vd-02-direct-booking.md](./vd-02-direct-booking.md) |
| VD-03 | Khám phá đội công khai & tin SOS | Implemented | [vd-03-public-teams-sos.md](./vd-03-public-teams-sos.md) |

## 3. Vai trò & điểm vào

- **Khách**: `/san-doi-tac`, `/chi-tiet-san`, `/ban-do-san-da-nang`, `/ban-do-san-khach`, `/kham-pha-doi-khach`, `/chi-tiet-doi-khach`, `/tim-nguoi-gap-sos-khach`; các trang dùng chung `/kham-pha-doi`, `/chi-tiet-doi`, `/tim-nguoi-gap-sos` cũng gọi API công khai.
- **Người chơi đã đăng nhập**: xem sân/khung giờ, đặt sân trực tiếp tại `/dat-san-chon-khung-gio`, theo dõi tại `/nguoi-choi/trang-thai-dat-san`. Danh sách đội công khai khi có phiên sẽ **ẩn các đội người dùng đã tham gia** (HOLD/PAID còn hiệu lực).
- **Chủ sân/Quản trị**: không dùng trực tiếp các trang này để quản trị; dữ liệu do miền [Vận hành chủ sân](../venue-owner/overview.md) và [Quản trị](../administration/overview.md) quản lý.

## 4. Quy tắc & dữ liệu dùng chung

- Chỉ hiển thị dữ liệu của `venues.status = ACTIVE`, `courts.status = ACTIVE`, môn `isActive = true` thuộc `FOOTBALL`, `PICKLEBALL`, `BADMINTON`.
- Khung giờ công khai phải: ở tương lai, không bị khóa, nằm trong giờ mở cửa, giá dương/nguyên/hợp lệ, không có booking `PENDING_APPROVAL`/`APPROVED`/`CONFIRMED`.
- Ngày/giờ theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`); các API danh sách giới hạn tối đa 100 bản ghi.
- Bản đồ dùng Leaflet + OSM; tọa độ lấy từ venue hoặc geocode Nominatim (tối đa 1 lượt geocode bù mỗi request danh sách sân).
- Đặt sân trực tiếp không đi qua PayOS; booking được tạo `CONFIRMED` với `paymentStatus = UNCOLLECTED`.

## 5. Phụ thuộc & khoảng trống

- Đọc `venues`, `courts`, `court_slots`, `court_bookings`, `sports`, `match_rooms`, `match_participants`, `urgent_player_requests`, `match_payments`.
- Ghi `court_bookings` (DIRECT) và `notifications`.
- Phụ thuộc ngoài: Nominatim/OSM (fair-use, lỗi mạng không chặn API), Leaflet tile OSM ở frontend, Cloudinary (ảnh sân do chủ sân tải lên).
- Khoảng trống: không có bộ lọc khoảng cách tọa độ thực trên backend (bản đồ lọc phía client theo tọa độ); đặt sân trực tiếp chưa có thanh toán online, chưa có API hủy của người chơi; khám phá đội/SOS inner join `court_bookings` nên trận tạo theo địa điểm `MANUAL` không xuất hiện công khai.

## 6. Tài liệu liên quan

- [Tổng quan hệ thống](../../../technical/01-tong-quan-he-thong.md)
- [Tích hợp bên ngoài](../../../technical/06-tich-hop-ben-ngoai.md)
- [Tính năng theo vai trò](../../../technical/03-tinh-nang-theo-vai-tro.md)
