import { Link } from "react-router-dom";

export default function TermsOfUse() {
  return <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-5 py-12 text-body">
    <h1 className="text-heading-1 font-heading-1">Điều khoản sử dụng SportSync</h1>
    <p>SportSync hỗ trợ kết nối người chơi, tổ chức đội và đặt sân thể thao. Khi sử dụng, bạn đồng ý tuân thủ các nguyên tắc dưới đây.</p>
    <h2 className="text-heading-3 font-heading-3">Tài khoản và ứng xử</h2>
    <p>Cung cấp thông tin chính xác, bảo vệ mật khẩu và không chia sẻ mã OTP. Không mạo danh, gian lận, quấy rối hoặc sử dụng dịch vụ cho hoạt động trái pháp luật.</p>
    <h2 className="text-heading-3 font-heading-3">Đội và đặt sân</h2>
    <p>Kiểm tra sân, thời gian, giá, khoản thanh toán và điều kiện hủy được hiển thị trước khi xác nhận. Chủ sân chịu trách nhiệm về thông tin cụm sân và giờ hoạt động đã đăng ký. Người chơi cần tuân thủ lịch và nội quy sân.</p>
    <h2 className="text-heading-3 font-heading-3">Đánh giá và điểm uy tín</h2>
    <p>Đánh giá phải trung thực. Điểm uy tín được cập nhật theo các sự kiện tham gia và đánh giá được hệ thống ghi nhận. Bạn có thể xem lịch sử và gửi khiếu nại từ trang điểm uy tín.</p>
    <h2 className="text-heading-3 font-heading-3">Hỗ trợ và quyền riêng tư</h2>
    <p>Khi có sai sót hoặc tranh chấp, sử dụng thông tin hỗ trợ được công bố trên hệ thống. Việc xử lý dữ liệu được mô tả tại <Link className="text-brand-700 underline" to="/chinh-sach-bao-mat">Chính sách bảo mật</Link>.</p>
    <Link to="/" className="text-brand-700 underline">Về trang chủ</Link>
  </main>;
}
