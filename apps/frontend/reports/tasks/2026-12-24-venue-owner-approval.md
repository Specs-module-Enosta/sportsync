# Báo cáo task frontend — Duyệt cụm sân chủ sân

## Yêu cầu và kết quả

Triển khai đợt 1 cổng đối tác trên giao diện hiện có: chủ sân tự đăng ký/chỉnh sửa cụm sân, thêm sân con thật, xem trạng thái duyệt; admin duyệt/từ chối cụm sân bằng dữ liệu thật. Chủ sân tự khai báo sân, giá và lịch trống bằng các màn hình quản lý đã có; admin chỉ duyệt cụm sân đăng ký.

Thay đổi chính:

- `src/lib/courts-api.ts`: thêm API tạo cụm sân, tạo sân, lấy danh sách chờ duyệt của admin, gửi quyết định duyệt/từ chối; bỏ trường `status` khỏi payload cập nhật cụm sân của chủ sân để khớp quy tắc duyệt lại phía máy chủ.
- `src/pages/partner/PartnerVenueComplexDetails.tsx`: thêm chế độ đăng ký cụm sân mới, giữ chỉnh sửa cụm sân hiện có, hiển thị trạng thái thật và hướng dẫn sửa để gửi duyệt lại; bỏ quyền chọn trạng thái công khai trên giao diện.
- `src/pages/partner/PartnerAddVenue.tsx`: nối form “Thêm sân” với API tạo sân thật, chọn cụm sân và môn thể thao từ dữ liệu máy chủ, bỏ dữ liệu mẫu và popup xác nhận giả; hiển thị trạng thái tải/lỗi/thành công.
- `src/pages/admin/AdminPartnerApproval.tsx`: thay danh sách hồ sơ tĩnh bằng hàng đợi chờ duyệt thật, có ghi chú/lý do từ chối, nút phê duyệt/từ chối, trạng thái tải/rỗng/lỗi/thành công; giữ thanh điều hướng và bố cục cổng quản trị ban đầu.
- `src/pages/public/SignUp.tsx`: chủ sân sau khi đăng ký được đưa tới trang đăng ký cụm sân; cập nhật lời giải thích về quy trình duyệt.
- `src/pages/public/SignIn.tsx`: chủ sân sau khi đăng nhập vào trang quản lý lượt đặt thay vì trang chi tiết thiếu `bookingId`.
- `README.md`: cập nhật mô tả luồng đăng ký/duyệt và giới hạn hiện tại.

Các màn hình lịch trống, bảng giá và duyệt lượt đặt hiện có vẫn giữ nguyên và tiếp tục dùng API hiện hành.

## Nhánh và commit

- Repository: `Sportsync-frontend`
- Nhánh: `feat/venue-owner-approval`, tạo từ local `develop`.
- Chưa commit (người dùng chưa yêu cầu commit).

## Tệp thay đổi

- `README.md`
- `src/lib/courts-api.ts`
- `src/pages/admin/AdminPartnerApproval.tsx`
- `src/pages/partner/PartnerAddVenue.tsx`
- `src/pages/partner/PartnerVenueComplexDetails.tsx`
- `src/pages/public/SignIn.tsx`
- `src/pages/public/SignUp.tsx`

## Kiểm tra

- `npm run lint` (ESLint): đạt.
- `npm run typecheck` (`tsc --noEmit`): đạt.
- `npm run build` (Vite): đạt.
- `git diff --check`: không có lỗi khoảng trắng.
- Frontend không khai báo test runner trong `package.json`, nên không có bộ test frontend để chạy.

## Giới hạn và việc tiếp theo

- Chưa kiểm thử end-to-end trên trình duyệt với backend và Neon thật trong phiên này; cần xác nhận trên môi trường có `DATABASE_URL`/`AUTH_SECRET` phù hợp.
- Lỗi từ chối hồ sơ chưa được lưu lịch sử hay hiển thị lại cho chủ sân; giao diện ghi rõ giới hạn này.
- Màn hình “Đặt sân hộ khách” và “Doanh thu & đối soát” thuộc đợt 2 và đợt 3, chưa được nối API trong đợt này.
