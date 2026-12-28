"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  createCourt,
  getActiveSports,
  getOwnerVenues,
  type ActiveSport,
  type OwnerVenue,
} from "@/lib/courts-api";

const CORE_SPORT_CODES = ["BADMINTON", "PICKLEBALL", "FOOTBALL"] as const;

function selectCoreSports(list: ActiveSport[]): ActiveSport[] {
  const core = CORE_SPORT_CODES
    .map((code) => list.find((s) => s.code === code))
    .filter((s): s is ActiveSport => Boolean(s));
  return core.length > 0 ? core : list;
}

const SPORT_META: Record<string, { label: string; hint: string; formats: string[] }> = {
  BADMINTON: { label: "Cầu lông", hint: "Sân đánh đơn / đôi trong nhà", formats: ["1v1", "2v2"] },
  PICKLEBALL: { label: "Pickleball", hint: "Sân Pickleball tiêu chuẩn", formats: ["1v1", "2v2"] },
  FOOTBALL: { label: "Bóng đá", hint: "Sân cỏ nhân tạo 5 / 7 / 11 người", formats: ["5v5", "7v7", "11v11"] },
};

function PartnerAddCourt() {
  const navigate = useNavigate();
  const [sports, setSports] = useState<ActiveSport[]>([]);
  const [venues, setVenues] = useState<OwnerVenue[]>([]);
  const [venueId, setVenueId] = useState("");
  const [sportId, setSportId] = useState("");
  const [name, setName] = useState("");
  const [surfaceType, setSurfaceType] = useState("");
  const [matchFormats, setMatchFormats] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const selectedSport = sports.find((sport) => String(sport.id) === sportId);
  const availableFormats = selectedSport ? SPORT_META[selectedSport.code]?.formats ?? [] : [];

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getActiveSports(controller.signal), getOwnerVenues(controller.signal)])
      .then(([list, owned]) => {
        const displaySports = selectCoreSports(list);
        setSports(displaySports);
        setVenues(owned);
        setSportId(displaySports[0] ? String(displaySports[0].id) : "");
        setVenueId(owned[0]?.id ?? "");
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Không thể tải danh sách sân.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!venueId || !sportId || !name.trim()) {
      setError("Vui lòng chọn cụm sân, môn thể thao và nhập tên sân.");
      return;
    }
    if (availableFormats.length > 0 && matchFormats.length === 0) {
      setError("Vui lòng chọn ít nhất một loại đấu.");
      return;
    }
    setSaving(true);
    try {
      await createCourt({
        venueId,
        sportId: Number(sportId),
        name: name.trim(),
        ...(availableFormats.length > 0 ? { matchFormats } : {}),
        ...(surfaceType.trim() ? { surfaceType: surfaceType.trim() } : {}),
      });
      setNotice(`Đã thêm sân con "${name.trim()}". Bước tiếp theo: thiết lập giá và khung giờ trống trong mục Lịch trống & bảo trì.`);
      setName("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể thêm sân.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex h-full min-h-screen w-full flex-col items-start bg-[#f2f7fd]">
      <AppHeader mode="partner" />
      <div className="flex w-full items-center justify-end gap-3 bg-white px-8 py-3 mobile:flex-wrap mobile:justify-start mobile:px-4">
        <div className="flex h-10 flex-none items-center justify-between gap-3 rounded-lg border border-solid border-neutral-border bg-white px-4">
          <span className="whitespace-nowrap text-body-bold font-body-bold text-default-font">
            {venues.find((venue) => venue.id === venueId)?.name ?? "Chưa có cụm sân"}
          </span>
        </div>
        <Button variant="secondary" onClick={() => navigate("/doi-tac/san-bang-gia")}>
          Sân con &amp; bảng giá
        </Button>
        <Button onClick={() => navigate("/doi-tac/dat-san-ho-khach")}>
          + Đặt sân hộ khách
        </Button>
      </div>
      <main className="mx-auto flex w-full max-w-[1024px] flex-col items-start gap-5 px-8 py-7 mobile:px-4 mobile:py-5">
        <h1 className="w-full text-heading-2 font-heading-2 text-default-font">
          Thêm sân con vào cụm sân
        </h1>
        {venues.length > 0 && (
          <p className="w-full text-body font-body text-neutral-600">
            Cụm sân đang chọn: {venues.find((venue) => venue.id === venueId)?.name ?? "Chọn cụm sân bên dưới"}
          </p>
        )}
        {error && (
          <p role="alert" className="w-full rounded-lg bg-error-50 p-3 text-error-800">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="w-full rounded-lg bg-success-50 p-3 text-success-800">
            {notice}
          </p>
        )}
        {notice && (
          <Button onClick={() => navigate("/doi-tac/lich-trong-bao-tri")}>
            Thiết lập giá và khung giờ
          </Button>
        )}
        {loading ? (
          <div role="status" className="w-full rounded-xl border border-neutral-border bg-white p-6 text-body text-neutral-600">
            Đang tải cụm sân và môn thể thao...
          </div>
        ) : venues.length === 0 ? (
          <section className="flex w-full flex-col items-start gap-3 rounded-xl border border-neutral-border bg-white p-6">
            <h2 className="text-heading-3 font-heading-3 text-default-font">Bước 1: Đăng ký cụm sân</h2>
            <p className="text-body text-neutral-700">
              Bạn cần tạo cụm sân trước. Sau khi đăng ký cụm sân, hãy thêm sân con vào đó, rồi thiết lập giá và khung giờ trống.
              Cụm sân cần được quản trị viên duyệt trước khi người chơi có thể đặt sân.
            </p>
            <Button onClick={() => navigate("/doi-tac/thong-tin-cum-san?create=1")}>
              Đăng ký cụm sân
            </Button>
          </section>
        ) : (
        <form
          onSubmit={handleSubmit}
          className="grid w-full grid-cols-[200px_minmax(0,1fr)] items-start gap-x-8 gap-y-5 rounded-xl border border-solid border-neutral-border bg-white px-6 py-6 mobile:grid-cols-1 mobile:gap-3 mobile:px-4 mobile:py-4"
          data-layer-name="New court form"
        >
          <label
            htmlFor="new-court-name"
            className="pt-2.5 text-body-bold font-body-bold text-default-font mobile:pt-0"
          >
            Tên sân con *
          </label>
          <input
            id="new-court-name"
            className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3] focus:border-brand-600"
            placeholder="VD: Sân Cầu lông 1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={80}
            type="text"
          />

          <span className="pt-2 text-body-bold font-body-bold text-default-font mobile:pt-0">
            Môn thể thao *
          </span>
          <div
            role="radiogroup"
            aria-label="Chọn môn thể thao"
            className="grid w-full grid-cols-3 gap-3 mobile:grid-cols-1"
          >
            {sports.map((sport) => {
              const selected = String(sport.id) === sportId;
              const meta = SPORT_META[sport.code];
              return (
                <button
                  key={sport.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setSportId(String(sport.id));
                    setMatchFormats([]);
                    setError("");
                  }}
                  className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                    selected
                      ? "border-[#1f5eff] bg-[#eff6ff] ring-1 ring-[#1f5eff]"
                      : "border-neutral-border bg-white hover:border-neutral-400 hover:bg-neutral-50"
                  }`}
                >
                  <span className="text-body-bold font-body-bold text-default-font">
                    {meta?.label ?? sport.name}
                  </span>
                  {meta && (
                    <span className="text-caption text-neutral-600">{meta.hint}</span>
                  )}
                </button>
              );
            })}
          </div>
          {availableFormats.length > 0 && (
            <>
              <span
                id="match-formats-label"
                className="pt-2 text-body-bold font-body-bold text-default-font mobile:pt-0"
              >
                Loại đấu *
              </span>
              <fieldset
                aria-labelledby="match-formats-label"
                className="flex flex-wrap gap-3"
              >
                {availableFormats.map((format) => (
                  <label
                    key={format}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-border px-4 py-3 text-body text-default-font has-[:checked]:border-[#1f5eff] has-[:checked]:bg-[#eff6ff]"
                  >
                    <input
                      type="checkbox"
                      value={format}
                      checked={matchFormats.includes(format)}
                      onChange={(event) => {
                        setMatchFormats((current) =>
                          event.target.checked
                            ? [...current, format]
                            : current.filter((item) => item !== format),
                        );
                        setError("");
                      }}
                      className="h-4 w-4 accent-[#1f5eff]"
                    />
                    {format.replace("v", " vs ")}
                  </label>
                ))}
              </fieldset>
            </>
          )}

          <label
            htmlFor="new-court-venue"
            className="pt-2.5 text-body-bold font-body-bold text-default-font mobile:pt-0"
          >
            Cụm sân chứa sân con *
          </label>
          <select
            id="new-court-venue"
            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-3 text-body text-default-font"
            value={venueId}
            onChange={(e) => setVenueId(e.target.value)}
            required
          >
            <option value="">Chọn cụm sân</option>
            {venues.map((venue) => (
              <option key={venue.id} value={venue.id}>
                {venue.name} · {venue.areaName}
              </option>
            ))}
          </select>

          <label
            htmlFor="new-court-surface"
            className="pt-2.5 text-body-bold font-body-bold text-default-font mobile:pt-0"
          >
            Mặt sân (không bắt buộc)
          </label>
          <input
            id="new-court-surface"
            className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3] focus:border-brand-600"
            placeholder="VD: Thảm PVC, cỏ nhân tạo..."
            value={surfaceType}
            onChange={(e) => setSurfaceType(e.target.value)}
            maxLength={50}
            type="text"
          />

          <p className="col-span-2 text-caption font-caption text-neutral-600 mobile:col-span-1">
            Bước tiếp theo: thiết lập giá và khung giờ trống trong mục Lịch trống &amp; bảo trì. Cụm sân phải được quản
            trị viên duyệt trước khi người chơi đặt sân.
          </p>
          <div className="col-span-2 flex flex-wrap gap-3 mobile:col-span-1">
            <Button
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation();
                navigate("/doi-tac/san-bang-gia");
              }}
            >
              Hủy thêm sân
            </Button>
            <Button
              type="submit"
              disabled={saving || loading || venues.length === 0 || sports.length === 0}
            >
              {saving ? "Đang thêm..." : "Thêm sân"}
            </Button>
          </div>
        </form>
        )}
      </main>
    </div>
  );
}

export default PartnerAddCourt;
