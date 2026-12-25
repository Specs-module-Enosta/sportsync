import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-heading-2 font-heading-2 text-default-font">Không tìm thấy trang</h1>
      <Link to="/" className="text-body-bold font-body-bold text-brand-700 hover:underline">
        Về trang chủ
      </Link>
      <Link to="/screens" className="text-caption text-subtext-color hover:underline">
        Xem danh sách màn hình
      </Link>
    </main>
  );
}
