"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import OwnerGuard from "./OwnerGuard";
import {
  getOwnerCourts,
  getOwnerProfile,
  getOwnerVenues,
  todayVietnamDate,
  updateOwnerProfile,
  type OwnerCourt,
  type OwnerProfile,
  type OwnerVenue,
} from "@/lib/courts-api";

function formatVietnamDate(iso: string | null | undefined): string {
  if (!iso || !Number.isFinite(Date.parse(iso))) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(iso));
}

function PartnerOwnerProfileContent() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<OwnerProfile | null>(null);
  const [venues, setVenues] = useState<OwnerVenue[]>([]);
  const [courts, setCourts] = useState<OwnerCourt[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const loading = loadedKey !== reloadKey;

  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getOwnerProfile(controller.signal),
      getOwnerVenues(controller.signal),
      getOwnerCourts(controller.signal, { from: todayVietnamDate(), to: todayVietnamDate() }),
    ])
      .then(([ownerData, venueList, courtList]) => {
        setProfile(ownerData);
        setVenues(venueList);
        setCourts(courtList);
        setDisplayName(ownerData.displayName || "");
        setPhone(ownerData.phone || "");
        setBio(ownerData.bio || "");
        setError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Không thể tải thông tin chủ sân.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(reloadKey);
      });
    return () => controller.abort();
  }, [reloadKey]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    const trimmedPhone = phone.trim().replace(/[\s()-]/g, "").replace(/^(?:\+84|0084)/, "0");
    if (!/^0[35789]\d{8}$/.test(trimmedPhone)) {
      setError("Vui lòng nhập số di động Việt Nam hợp lệ để sử dụng đăng nhập.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateOwnerProfile({
        displayName: displayName.trim(),
        phone: trimmedPhone,
        bio: bio.trim(),
      });
      setProfile(updated);
      setPhone(updated.phone ?? "");
      setNotice("Đã lưu thông tin chủ sân thành công.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể lưu thông tin chủ sân.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex h-full min-h-screen w-full flex-col items-start bg-[#f2f7fd]">
      <AppHeader mode="partner" hasVenues={venues.length > 0} />

      <main className="mx-auto flex w-full max-w-[1120px] flex-col items-start gap-5 px-8 py-7 mobile:px-4">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-heading-2 font-heading-2 text-default-font">
              Thông tin chủ sân
            </h1>
            <p className="text-body font-body text-neutral-600">
              Quản lý hồ sơ tài khoản chủ sân, số điện thoại liên hệ và danh sách cơ sở đang vận hành.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
            Làm mới
          </Button>
        </div>

        {notice && (
          <div className="w-full rounded-lg border border-success-300 bg-success-50 px-4 py-3 text-body-bold text-success-800">
            {notice}
          </div>
        )}

        {error && (
          <div className="flex w-full items-center justify-between rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-body-bold text-error-800">
            <span>{error}</span>
            <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              Thử lại
            </Button>
          </div>
        )}

        {loading ? (
          <div className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">
            Đang tải thông tin chủ sân...
          </div>
        ) : profile && (
          <section className="grid w-full grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-start gap-6 mobile:grid-cols-1">
            <form
              onSubmit={handleSave}
              className="flex flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-white p-6 mobile:p-4"
            >
              <h2 className="text-heading-3 font-heading-3 text-default-font">
                Hồ sơ tài khoản chủ sân
              </h2>

              <label className="flex w-full flex-col gap-1.5">
                <span className="text-body-bold text-default-font">Tên chủ sân / Tên hiển thị</span>
                <input
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-body text-default-font outline-none focus-visible:outline-2 focus-visible:outline-brand-600"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="VD: Nguyễn Văn Huy Tuấn"
                  maxLength={80}
                />
              </label>

              <label className="flex w-full flex-col gap-1.5">
                <span className="text-body-bold text-default-font">Tên đăng nhập</span>
                <input className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5"
                  value={profile.username ?? ""} placeholder="Tài khoản cũ: đăng nhập bằng SĐT hoặc email" readOnly />
              </label>
              <label className="flex w-full flex-col gap-1.5">
                <span className="text-body-bold text-default-font">Email (không bắt buộc)</span>
                <input
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-body text-neutral-600"
                  value={profile.email ?? ""}
                  readOnly
                />
              </label>

              <label className="flex w-full flex-col gap-1.5">
                <span className="text-body-bold text-default-font">Số điện thoại liên hệ</span>
                <input
                  type="tel"
                  required
                  maxLength={24}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-body text-default-font outline-none focus-visible:outline-2 focus-visible:outline-brand-600"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                />
              </label>

              <label className="flex w-full flex-col gap-1.5">
                <span className="text-body-bold text-default-font">Giới thiệu / Ghi chú liên hệ</span>
                <textarea
                  rows={3}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-body text-default-font outline-none focus-visible:outline-2 focus-visible:outline-brand-600"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Thông tin hỗ trợ khách đặt sân, giờ trực hotline..."
                  maxLength={500}
                />
              </label>

              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={saving}>
                  {saving ? "Đang lưu..." : "Lưu thông tin chủ sân"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => navigate("/doi-mat-khau")}>Đổi mật khẩu</Button>
              </div>
            </form>

            <aside className="flex flex-col gap-5">
              <section className="flex flex-col gap-3 rounded-xl border border-solid border-neutral-border bg-white p-6 mobile:p-4">
                <h2 className="text-heading-3 font-heading-3 text-default-font">
                  Trạng thái tài khoản
                </h2>
                <div className="flex items-center justify-between text-body">
                  <span className="text-neutral-600">Vai trò</span>
                  <span className="rounded bg-brand-50 px-2.5 py-0.5 text-caption-bold text-brand-700">
                    Chủ sân ({profile.role})
                  </span>
                </div>
                <div className="flex items-center justify-between text-body">
                  <span className="text-neutral-600">Trạng thái</span>
                  <span className="rounded bg-success-50 px-2.5 py-0.5 text-caption-bold text-success-800">
                    {profile.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-body">
                  <span className="text-neutral-600">Ngày tham gia</span>
                  <span className="font-medium text-default-font">
                    {formatVietnamDate(profile.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-body">
                  <span className="text-neutral-600">Quy mô quản lý</span>
                  <span className="font-medium text-default-font">
                    {venues.length} cụm sân · {courts.length} sân con
                  </span>
                </div>
              </section>

              <section className="flex flex-col gap-3 rounded-xl border border-solid border-neutral-border bg-white p-6 mobile:p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-heading-3 font-heading-3 text-default-font">
                    Cụm sân đang vận hành
                  </h2>
                  <Button variant="secondary" onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>
                    Chỉnh sửa
                  </Button>
                </div>
                {venues.length === 0 ? (
                  <p className="text-body text-neutral-600">Chưa có cụm sân nào gắn với tài khoản.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {venues.map((v) => {
                      const count = courts.filter((c) => c.venue.id === v.id).length;
                      return (
                        <div
                          key={v.id}
                          className="rounded-lg border border-neutral-border bg-neutral-50 px-3.5 py-2.5"
                        >
                          <p className="text-body-bold text-default-font">{v.name}</p>
                          <p className="text-caption text-neutral-600">
                            {v.address} · {count} sân con ({v.status})
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </aside>
          </section>
        )}
      </main>
    </div>
  );
}

export default function PartnerOwnerProfile() {
  return (
    <OwnerGuard>
      <PartnerOwnerProfileContent />
    </OwnerGuard>
  );
}
