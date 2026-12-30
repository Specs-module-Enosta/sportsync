import { Link } from "react-router-dom";

export default function PrivacyPolicy() {
  return <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-5 py-12 text-body">
    <h1 className="text-heading-1 font-heading-1">Chính sách bảo mật SportSync</h1>
    <h2 className="text-heading-3 font-heading-3">Dữ liệu sử dụng</h2>
    <p>SportSync xử lý tên đăng nhập, số điện thoại, email, thông tin hồ sơ, lịch tham gia, đặt sân, thanh toán và đánh giá để cung cấp dịch vụ. Email bắt buộc khi đăng ký để xác minh tài khoản và hỗ trợ khôi phục mật khẩu.</p>
    <h2 className="text-heading-3 font-heading-3">Mục đích và chia sẻ</h2>
    <p>Dữ liệu được sử dụng để xác thực, quản lý đội, đặt sân, xử lý thanh toán và hỗ trợ. Thông tin cần thiết cho giao dịch được xử lý bởi đơn vị thanh toán; email được chuyển tới nhà cung cấp gửi thư để gửi mã xác minh và khôi phục mật khẩu. Không chia sẻ mật khẩu hoặc mã OTP với người khác.</p>
    <h2 className="text-heading-3 font-heading-3">Hồ sơ và bảo vệ tài khoản</h2>
    <p>Tên hiển thị, giới thiệu và thông tin thể thao có thể xuất hiện trong cộng đồng. Danh tính người gửi đánh giá không được công bố trên hồ sơ. Mật khẩu được lưu dưới dạng băm; JWT được dùng để xác thực và cookie HttpOnly duy trì đăng nhập trên trình duyệt.</p>
    <h2 className="text-heading-3 font-heading-3">Quyền của bạn</h2>
    <p>Bạn có thể xem và sửa thông tin hồ sơ, đổi mật khẩu hoặc liên hệ bộ phận hỗ trợ qua thông tin được công bố trên hệ thống để yêu cầu xử lý dữ liệu cá nhân. Một số dữ liệu giao dịch có thể cần được giữ theo nghĩa vụ pháp lý và giải quyết tranh chấp.</p>
    <Link to="/dieu-khoan-su-dung" className="text-brand-700 underline">Điều khoản sử dụng</Link>
    <Link to="/" className="text-brand-700 underline">Về trang chủ</Link>
  </main>;
}
