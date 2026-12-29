import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getPlayerProfile, updatePlayerProfile, type PlayerProfileData } from "@/lib/player-profile-api";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";

function PlayerEditProfile({ onComplete }: { onComplete?: () => void } = {}) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<PlayerProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || saving) return;
    const displayName = profile.displayName.trim();
    const bio = profile.bio.trim();
    if (!displayName || displayName.length > 80) {
      setFieldError("Tên hiển thị phải có từ 1 đến 80 ký tự.");
      return;
    }
    if (bio.length > 500) {
      setFieldError("Giới thiệu không được quá 500 ký tự.");
      return;
    }
    setFieldError("");
    setError("");
    setSaving(true);
    try {
      await updatePlayerProfile({ displayName, bio, readyToPlay: profile.readyToPlay });
      if (onComplete) onComplete();
      else navigate("/nguoi-choi/ho-so-ca-nhan", { state: { profileSaved: true } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể lưu hồ sơ. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-full w-full flex-col bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1024px] flex-col gap-6 px-8 py-10 mobile:px-4 mobile:py-6">
        <header>
          <p className="text-sm font-semibold text-[#1447e6]">HỒ SƠ THỂ THAO</p>
          <h1 className="mt-1 text-3xl font-bold text-neutral-900 mobile:text-2xl">{onComplete ? "Cập nhật hồ sơ trước khi tạo đội" : "Chỉnh sửa hồ sơ"}</h1>
          <p className="mt-2 text-sm text-neutral-600">Thông tin được lưu vào tài khoản của bạn.{onComplete ? " Lưu hồ sơ để tiếp tục nhập thông tin đội." : ""}</p>
        </header>
        {loading ? <p role="status">Đang tải hồ sơ…</p> : !profile ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <p role="alert">{error || "Không thể tải hồ sơ."}</p>
            <div className="mt-4 flex items-center gap-3">
              <Button onClick={() => { setError(""); setLoading(true); setRetry((value) => value + 1); }}>Thử lại</Button>
              <Link className="text-blue-700 underline" to="/dang-nhap">Đăng nhập</Link>
            </div>
          </div>
        ) : (
          <div className="grid w-full grid-cols-[1fr_300px] items-start gap-5 mobile:grid-cols-1">
            <form onSubmit={(event) => { void submit(event); }} className="flex flex-col gap-5 rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-neutral-900">Thông tin cá nhân</h2>
              <div className="flex flex-col gap-2">
                <label htmlFor="display-name" className="text-sm font-semibold">Tên hiển thị</label>
                <input id="display-name" type="text" required maxLength={80} value={profile.displayName}
                  onChange={(event) => { setProfile({ ...profile, displayName: event.target.value }); setFieldError(""); }}
                  aria-invalid={Boolean(fieldError)} aria-describedby={fieldError ? "profile-field-error" : undefined}
                  className="w-full rounded-xl border border-neutral-300 px-4 py-3 focus-visible:outline-2 focus-visible:outline-blue-700" />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="profile-bio" className="text-sm font-semibold">Giới thiệu</label>
                <textarea id="profile-bio" rows={4} maxLength={500} value={profile.bio}
                  onChange={(event) => { setProfile({ ...profile, bio: event.target.value }); setFieldError(""); }}
                  className="w-full rounded-xl border border-neutral-300 px-4 py-3 focus-visible:outline-2 focus-visible:outline-blue-700" />
                <p className="text-xs text-neutral-600">{profile.bio.length}/500 ký tự</p>
              </div>
              {fieldError && <p id="profile-field-error" role="alert" className="text-sm text-red-700">{fieldError}</p>}
              <p className="rounded-xl bg-neutral-50 p-3 text-sm text-neutral-700">
                Trình độ thể thao được xác định từ dữ liệu đánh giá, không chỉnh sửa tại đây.
              </p>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-blue-50 p-4 text-sm">
                <input type="checkbox" checked={profile.readyToPlay}
                  onChange={(event) => setProfile({ ...profile, readyToPlay: event.target.checked })}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-blue-700" />
                <span><strong>Sẵn sàng tham gia đội</strong><br />Cho người khác biết bạn đang muốn ra sân.</span>
              </label>
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <div className="flex flex-wrap gap-3 border-t border-neutral-100 pt-5">
                <Button type="submit" disabled={saving}>{saving ? "Đang lưu…" : onComplete ? "Lưu hồ sơ và tạo đội" : "Lưu thay đổi"}</Button>
                <Button variant="secondary" onClick={() => navigate("/nguoi-choi/ho-so-ca-nhan")}>Quay lại</Button>
              </div>
            </form>
            <aside className="rounded-2xl bg-[#0f172b] p-6 text-sm leading-6 text-white">
              <h2 className="font-semibold text-[#a2f4fd]">Quyền riêng tư</h2>
              <p className="mt-3 text-[#e2e8f0]">Thông tin đánh giá trên hồ sơ không bao gồm tên hoặc ảnh người gửi. Bạn có thể xem điểm uy tín và lịch sử đánh giá trong hồ sơ cá nhân.</p>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

export default PlayerEditProfile;
