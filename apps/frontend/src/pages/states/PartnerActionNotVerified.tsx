import { Link } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";

export default function PartnerActionNotVerified() {
  return (
    <div className="flex min-h-full flex-col bg-page-background">
      <AppHeader mode="partner" />
      <main className="mx-auto w-full max-w-2xl px-6 py-12">
        <h1 className="text-heading-2 font-heading-2">Chưa xác minh thao tác</h1>
        <p className="mt-4 text-body text-subtext-color">
          Đường dẫn trạng thái cũ không chứng minh thay đổi đã được lưu. Hãy mở dữ liệu
          mới nhất trong cổng chủ sân trước khi tiếp tục.
        </p>
        <div className="mt-6 flex gap-4">
          <Link to="/doi-tac/quan-ly-luot-dat" className="text-brand-700 underline">Quản lý lượt đặt</Link>
          <Link to="/doi-tac/lich-trong-bao-tri" className="text-brand-700 underline">Lịch sân</Link>
        </div>
      </main>
    </div>
  );
}
