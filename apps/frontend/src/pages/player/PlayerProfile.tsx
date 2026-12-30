import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getPlayerProfile, type PlayerProfileData } from "@/lib/player-profile-api";
import { AppHeader } from "@/ui/components/AppHeader";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { getMyReputation, type MyReputation } from "@/lib/player-community-api";

function PlayerProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const saved = Boolean((location.state as { profileSaved?: boolean } | null)?.profileSaved);
  const [profile, setProfile] = useState<PlayerProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [reputation, setReputation] = useState<MyReputation | null>(null);
  const [reputationError, setReputationError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getMyReputation(controller.signal).then((data) => {
      if (!controller.signal.aborted) { setReputation(data); setReputationError(""); }
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setReputationError(cause instanceof Error ? cause.message : "Không thể tải điểm uy tín.");
    });
    getPlayerProfile(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setProfile(data); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải hồ sơ.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);

  return (
    <div className="flex min-h-full w-full flex-col bg-page-background">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1040px] flex-col gap-6 px-6 py-10 mobile:px-4 mobile:py-6">
        <header className="flex w-full flex-wrap items-end gap-4">
          <div className="mr-auto">
            <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">Hồ sơ cá nhân</h1>
            <p className="mt-2 text-body font-body text-subtext-color">Hồ sơ thể thao của bạn trong cộng đồng SportSync.</p>
          </div>
          {profile && <Button variant="secondary" onClick={() => navigate("/nguoi-choi/chinh-sua-ho-so")}>Chỉnh sửa hồ sơ</Button>}
        </header>
        {saved && <p role="status" className="w-full rounded-lg bg-green-50 p-3 text-green-900">Đã lưu hồ sơ thành công.</p>}
        {loading ? <p role="status">Đang tải hồ sơ…</p> : !profile ? (
          <section className="w-full rounded-xl border border-neutral-200 bg-white p-6">
            <p role="alert">{error || "Không thể tải hồ sơ."}</p>
            <div className="mt-4 flex items-center gap-4">
              <Button onClick={() => { setError(""); setLoading(true); setRetry((value) => value + 1); }}>Thử lại</Button>
              <Link className="text-blue-700 underline" to="/dang-nhap">Đăng nhập</Link>
            </div>
          </section>
        ) : (
          <>
            <section className="w-full overflow-hidden rounded-xl border border-neutral-border bg-default-background">
              <div className="grid h-32 grid-cols-3">
                <div className="bg-neutral-900" /><div className="bg-brand-700" /><div className="bg-[#0092b8]" />
              </div>
              <div className="flex flex-wrap items-center gap-4 p-6 mobile:p-4">
                <Avatar size="large" />
                <div className="min-w-0 flex-1">
                  <h2 className="break-words text-heading-2 font-heading-2 text-default-font">{profile.displayName || "Chưa đặt tên hiển thị"}</h2>
                </div>
                <Badge variant={profile.readyToPlay ? "success" : "neutral"} className="shrink-0">
                  {profile.readyToPlay ? "Sẵn sàng tham gia" : "Chưa sẵn sàng tham gia"}
                </Badge>
                <p className="w-full whitespace-pre-line break-words text-body font-body text-default-font">{profile.bio || "Chưa có giới thiệu."}</p>
              </div>
            </section>
            <section className="w-full rounded-xl border border-neutral-border bg-default-background p-6 mobile:p-4">
              <h2 className="text-heading-3 font-heading-3 text-default-font">Môn thể thao</h2>
              <Link className="mt-2 inline-block text-brand-700 underline" to="/nguoi-choi/trinh-do-the-thao">Xem trình độ và đánh giá theo môn thể thao</Link>
            </section>
            <section className="w-full rounded-xl border border-neutral-border bg-default-background p-6 mobile:p-4">
              <h2 className="text-heading-3 font-heading-3 text-default-font">Điểm uy tín</h2>
              {reputation ? <p className="mt-2 text-heading-2 font-heading-2">{reputation.user.reputationScore} / 100</p>
                : <p role={reputationError ? "alert" : "status"} className="mt-2">{reputationError || "Đang tải điểm uy tín…"}</p>}
              <Link className="mt-2 inline-block text-brand-700 underline" to="/nguoi-choi/trust-score">Xem lịch sử điểm và khiếu nại</Link>
            </section>
            <nav aria-label="Chức năng hồ sơ cá nhân" className="grid w-full grid-cols-3 gap-3 mobile:grid-cols-1">
              {[
                ["/nguoi-choi/tong-quan", "Tổng quan người chơi"],
                ["/nguoi-choi/chinh-sua-ho-so", "Chỉnh sửa hồ sơ"],
                ["/doi-mat-khau", "Đổi mật khẩu"],
                ["/nguoi-choi/doi-cua-toi", "Đội của tôi"],
                ["/tao-doi-1-thong-tin-doi", "Tạo đội"],
                ["/nguoi-choi/lich-su-ghep-tran", "Lịch sử tham gia"],
                ["/nguoi-choi/san-da-dat", "Sân đã đặt & chuẩn bị đá"],
                ["/nguoi-choi/trang-thai-dat-san", "Đặt sân của tôi"],
                ["/nguoi-choi/giao-dich-cua-toi", "Ví và giao dịch"],
                ["/nguoi-choi/trust-score", "Điểm uy tín và khiếu nại"],
                ["/nguoi-choi/trinh-do-the-thao", "Trình độ thể thao"],
                ["/nguoi-choi/danh-gia-nguoi-choi", "Đánh giá người chơi"],
                ["/nguoi-choi/trung-tam-thong-bao", "Thông báo"],
                ["/nguoi-choi/bao-cao-vi-pham", "Báo cáo vi phạm"],
                ["/nguoi-choi/diem-danh-qr", "Điểm danh QR"],
                ["/nguoi-choi/quan-ly-doi", "Quản lý đội"],
                ["/nguoi-choi/dang-tim-nguoi-gap-sos", "Tìm người gấp SOS"],
                ["/nguoi-choi/danh-sach-cho-rut-lui", "Danh sách chờ và rút lui"],
                ["/nguoi-choi/trang-thai-hoan-tien", "Trạng thái hoàn tiền"],
                ["/dieu-khoan-su-dung", "Điều khoản sử dụng"],
                ["/chinh-sach-bao-mat", "Chính sách bảo mật"],
              ].map(([path, label]) => <Link key={path} to={path}
                className="rounded-xl border border-neutral-border bg-white p-4 text-brand-700 hover:bg-brand-50">{label}</Link>)}
            </nav>
          </>
        )}
      </main>
    </div>
  );
}

export default PlayerProfile;
