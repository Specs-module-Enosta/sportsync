import { Link } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";

export default function OwnerOnboardingRedirect() {
  return (
    <div className="flex min-h-full w-full flex-col bg-page-background">
      <AppHeader mode="guest" />
      <main className="mx-auto w-full max-w-2xl px-6 py-12">
        <h1 className="text-heading-2 font-heading-2">Đăng ký chủ sân</h1>
        <p className="mt-4 text-body text-subtext-color">
          Biểu mẫu hồ sơ và xác thực cũ không gửi thông tin lên hệ thống. Hãy dùng luồng đăng ký
          tài khoản và đăng ký cụm sân thật; hồ sơ cụm sân sau đó được vận hành xét duyệt.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/dang-ky" className="rounded-md bg-brand-600 px-4 py-3 text-white focus-visible:outline-2">
            Tạo tài khoản chủ sân
          </Link>
          <Link to="/dang-nhap" className="rounded-md border border-neutral-border bg-white px-4 py-3 focus-visible:outline-2">
            Đã có tài khoản? Đăng nhập
          </Link>
          <Link to="/doi-tac/thong-tin-cum-san" className="rounded-md border border-neutral-border bg-white px-4 py-3 focus-visible:outline-2">
            Quản lý cụm sân
          </Link>
        </div>
      </main>
    </div>
  );
}
