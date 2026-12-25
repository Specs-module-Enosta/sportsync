# Báo cáo task frontend — Tra cứu sân đối tác công khai

## Yêu cầu và kết quả

Tiếp tục hoàn thiện chức năng theo giao diện ban đầu; ưu tiên trang “Sân đối tác” công khai. Người dùng xác nhận làm phần tra cứu trước, không triển khai đặt sân trực tiếp, và cho phép tiếp tục trên nhánh hiện tại với thay đổi đợt 1–3 chưa commit.

- `PartnerVenues.tsx`: thay 6 thẻ sân, giá, ảnh, đánh giá, khoảng cách và giờ cập nhật mẫu bằng danh sách từ `GET /public/venues`; bộ lọc tên/địa chỉ, khu vực, môn thể thao, ngày (theo giờ Việt Nam), khung giờ từ/đến; hiển thị số sân phù hợp, số sân con, số slot trống, giá thấp nhất mỗi khung giờ; loading/rỗng/lỗi + thử lại. Thẻ không còn điều hướng sang trang chi tiết mẫu.
- `public-venues-api.ts`: gọi API dựa trên `VITE_API_URL` hoặc `/api`, validate dữ liệu đầu vào và phản hồi JSON, hiển thị lỗi HTTP rõ ràng. Không cần đăng nhập, không gắn thông tin đăng nhập/owner vào trang công khai.
- `VenueCard.tsx`: khi chưa có ảnh thật hiển thị “Chưa có ảnh sân”, ẩn sao khi không có rating; cho phép nhãn đơn vị giá là `/ khung giờ` thay vì tự nhận định `/ giờ`.
- `README.md`: ghi phạm vi trang tra cứu và giới hạn đặt sân/chi tiết.

## Nhánh và commit

- Repository: `Sportsync-frontend`, nhánh `feat/venue-owner-approval`, base local `develop`; tiếp tục trên nhánh có thay đổi chưa commit theo xác nhận của người dùng. Không tạo nhánh mới, commit, push, merge hay deploy.

## Tệp thay đổi

- `src/lib/public-venues-api.ts` (mới)
- `src/pages/public/PartnerVenues.tsx`
- `src/ui/components/VenueCard/VenueCard.tsx`
- `README.md`
- `reports/tasks/2026-12-24-public-venue-discovery.md` (mới)

## Kiểm tra

- `npm run lint`: đạt.
- `npm run typecheck`: đạt.
- `npm run build`: đạt.
- `git diff --check`: không có lỗi khoảng trắng; Git cảnh báo LF/CRLF trên Windows.
- Frontend không có test runner trong `package.json`; chưa có test component tự động.

## Giới hạn / việc tiếp theo

- Chưa E2E trên trình duyệt với API/DB thật; cần database kiểm thử được xác nhận. Không chạy migration hay kết nối database.
- Trang chi tiết sân, đặt sân trực tiếp và thanh toán chưa được nối API; thẻ kết quả không liên kết đến trang chi tiết đang chứa thông tin mẫu để tránh gây hiểu nhầm.
- Không có dữ liệu ảnh/đánh giá/khoảng cách thực trong API/schema hiện tại; trang công khai không dựng thông tin giả.
- Đã đối chiếu hợp đồng `GET /public/venues` với backend: query `search/sport/area/date/from/to`, phản hồi `{date, venues}`, các trường và kiểu dữ liệu khớp. Chưa kiểm chứng runtime trên DB thật.
- Báo cáo tổng: `D:\Sportsync\reports\tasks\2026-12-24-public-venue-discovery.md`.
