import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getPlayerProfile, type PlayerProfileData } from "@/lib/player-profile-api";
import { AppHeader } from "@/ui/components/AppHeader";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PlayerProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const saved = Boolean((location.state as { profileSaved?: boolean } | null)?.profileSaved);
  const [profile, setProfile] = useState<PlayerProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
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
              <p className="mt-2 text-body text-subtext-color">Chưa có dữ liệu trình độ được công bố. Trình độ không thể chỉnh sửa trong hồ sơ cá nhân.</p>
            </section>
            <section className="w-full rounded-xl border border-neutral-border bg-default-background p-6 mobile:p-4">
              <h2 className="text-heading-3 font-heading-3 text-default-font">Đánh giá cộng đồng</h2>
              <p className="mt-2 text-body text-subtext-color">Chưa có kết quả được công bố. Danh tính người gửi không hiển thị trên hồ sơ.</p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default PlayerProfile;
