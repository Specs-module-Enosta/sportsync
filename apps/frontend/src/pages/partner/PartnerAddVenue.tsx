"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import { createCourt, getActiveSports, getOwnerVenues, type ActiveSport, type OwnerVenue } from "@/lib/courts-api";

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
        setSports(list);
        setVenues(owned);
        setSportId(list[0] ? String(list[0].id) : "");
        setVenueId(owned[0]?.id ?? "");
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Không thể tải danh sách sân.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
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
        venueId, sportId: Number(sportId), name: name.trim(),
        ...(availableFormats.length > 0 ? { matchFormats } : {}),
        ...(surfaceType.trim() ? { surfaceType: surfaceType.trim() } : {}),
      });
      setNotice(`Đã thêm sân "${name.trim()}". Bạn có thể khai báo giá và khung giờ trống.`);
      setName("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể thêm sân.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div
      className="flex h-full w-full flex-col items-start bg-[#f2f7fd]"
    >
      <AppHeader mode="partner" />
      <div
        className="flex w-full items-center justify-end gap-3 bg-white px-8 py-3 mobile:flex-wrap mobile:justify-start mobile:px-4"
      >
        <div
          className="flex h-10 items-center justify-between rounded-lg border border-solid border-neutral-border bg-white px-4 flex-none gap-3"
        >
          <span
            className="whitespace-nowrap text-body-bold font-body-bold text-default-font"
          >
            {venues.find((venue) => venue.id === venueId)?.name ?? "Chưa có cụm sân"}
          </span>
          <svg
            className="font-['Inter'] text-[14px] font-[400] leading-[20px] text-neutral-600 h-4 w-4 flex-none"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
          >
            <path
              d="m6 9 6 6 6-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="1"
            />
          </svg>
        </div>
        <span
          className="text-body font-body text-[#5b6b82] rounded-lg border border-[#dce6f2] px-3 py-2"
        >
          Khai báo sân mới
        </span>
        <span
          className="text-body-bold font-body-bold text-white rounded-md bg-[#1f5eff] px-4 py-2.5 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/doi-tac/dat-san-ho-khach"); }}
        >
          + Đặt sân hộ khách
        </span>
      </div>
      <main
        className="flex w-full max-w-[1280px] flex-col items-start gap-5 px-8 py-7 mx-auto mobile:px-4 mobile:py-5"
      >
        <h1
          className="w-full text-heading-2 font-heading-2 text-default-font"
        >
          Thêm sân vào cụm sân
        </h1>
        <p
          className="w-full text-body font-body text-neutral-600"
        >
          {venues.find((venue) => venue.id === venueId)?.name ?? "Đăng ký cụm sân trước khi thêm sân"}
        </p>
        {error && <p role="alert" className="w-full rounded-lg bg-error-50 p-3 text-error-800">{error}</p>}
        {notice && <p role="status" className="w-full rounded-lg bg-success-50 p-3 text-success-800">{notice}</p>}
        {!loading && venues.length === 0 && (
          <Button onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>Đăng ký cụm sân</Button>
        )}
        <form onSubmit={handleSubmit}
          className="w-full items-center rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 grid grid-cols-[200px_minmax(0,1fr)] gap-x-8 gap-y-5 mobile:gap-3 mobile:px-4 mobile:py-4 mobile:grid-cols-1"
          data-layer-name="New venue form"
        >
          <label htmlFor="new-court-name"
            className="text-body-bold font-body-bold text-default-font"
          >
            Tên sân *
          </label>
          <input
            id="new-court-name"
            className="grow shrink-0 basis-0 rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
            placeholder=""
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={80}
            type="text"
          />
          <span className="text-body-bold font-body-bold text-default-font">
            Môn thể thao *
          </span>
          <div
            role="radiogroup"
            aria-label="Chọn môn thể thao"
            className="grid w-full grid-cols-3 gap-3 mobile:grid-cols-1"
          >
            {sports.map((sport) => {
              const meta = SPORT_META[sport.code];
              return (
                <label
                  key={sport.id}
                  className="flex cursor-pointer flex-col items-start gap-1 rounded-xl border border-neutral-border bg-white p-3.5 text-left transition hover:border-neutral-400 hover:bg-neutral-50 has-[:checked]:border-[#1f5eff] has-[:checked]:bg-[#eff6ff] has-[:checked]:ring-1 has-[:checked]:ring-[#1f5eff] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-600"
                >
                  <input
                    type="radio"
                    name="court-sport"
                    value={sport.id}
                    checked={String(sport.id) === sportId}
                    onChange={() => {
                      setSportId(String(sport.id));
                      setMatchFormats([]);
                      setError("");
                    }}
                    className="sr-only"
                  />
                  <span className="text-body-bold font-body-bold text-default-font">{meta?.label ?? sport.name}</span>
                  {meta && <span className="text-caption text-neutral-600">{meta.hint}</span>}
                </label>
              );
            })}
          </div>
          {availableFormats.length > 0 && (
            <>
              <span id="match-formats-label" className="text-body-bold font-body-bold text-default-font">
                Loại đấu *
              </span>
              <fieldset aria-labelledby="match-formats-label" className="flex flex-wrap gap-3">
                {availableFormats.map((format) => (
                  <label key={format} className="flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-border px-4 py-3 text-body text-default-font has-[:checked]:border-[#1f5eff] has-[:checked]:bg-[#eff6ff]">
                    <input
                      type="checkbox"
                      value={format}
                      checked={matchFormats.includes(format)}
                      onChange={(event) => {
                        setMatchFormats((current) => event.target.checked
                          ? [...current, format]
                          : current.filter((item) => item !== format));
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
          <label htmlFor="new-court-venue"
            className="text-body-bold font-body-bold text-default-font"
          >
            Cụm sân *
          </label>
          <select id="new-court-venue" className="rounded-md border border-neutral-300 bg-white px-3 py-3" value={venueId} onChange={(e) => setVenueId(e.target.value)} required>
            <option value="">Chọn cụm sân</option>
            {venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.name} · {venue.areaName}</option>)}
          </select>
          <label htmlFor="new-court-surface"
            className="text-body-bold font-body-bold text-default-font"
          >
            Mặt sân (không bắt buộc)
          </label>
          <input
            id="new-court-surface"
            className="grow shrink-0 basis-0 rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
            placeholder=""
            value={surfaceType}
            onChange={(e) => setSurfaceType(e.target.value)}
            maxLength={50}
            type="text"
          />
          <p
            className="grow shrink-0 basis-0 text-caption font-caption text-neutral-600 col-span-2 flex flex-wrap gap-3 mobile:col-span-1"
          >
            Chủ sân tự khai báo giá và khung giờ ở mục Lịch &amp; bảo trì. Cụm sân phải được quản trị viên duyệt trước khi người chơi đặt sân.
          </p>
          <div
            className="flex grow shrink-0 basis-0 flex-wrap gap-3 col-span-2 text-caption font-caption text-neutral-600 items-stretch mobile:col-span-1 mobile:items-stretch"
          >
            <Button
              variant="secondary"
              onClick={(e) => { e.stopPropagation(); navigate("/doi-tac/san-bang-gia"); }}
            >
              Hủy thêm sân
            </Button>
            <Button type="submit" disabled={saving || loading || venues.length === 0 || sports.length === 0}>
              {saving ? "Đang thêm..." : "Thêm sân"}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default PartnerAddCourt;
