"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  getPublicVenueDetails,
  getPublicVenues,
  todayVietnamVenueDate,
  validVenueDate,
  type PublicVenue,
  type PublicVenueDetails,
} from "@/lib/public-venues-api";
import {
  formatVietnamTime,
  type MatchSportCode,
} from "@/lib/matches-api";
import {
  formatDateDotTime,
  matchFormatOption,
  readCreateTeamDraft,
  saveCreateTeamDraft,
  type CreateTeamLocationDraft,
} from "@/lib/create-team-draft";

const SPORTS: { code: MatchSportCode; label: string }[] = [
  { code: "FOOTBALL", label: "Bóng đá" },
  { code: "BADMINTON", label: "Cầu lông" },
  { code: "PICKLEBALL", label: "Pickleball" },
];
const inputClass = "w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none";
const labelClass = "w-full text-body-bold font-body-bold text-default-font";

function formatVnd(value: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(value)}đ`;
}

function CreateTeamStep2VenueTime() {
  const navigate = useNavigate();
  const [initial] = useState(readCreateTeamDraft);
  const saved = initial.location;
  const savedPartner = saved?.locationType === "PARTNER_VENUE" ? saved : undefined;
  const teamSport = SPORTS.find((sport) => sport.code === initial.sportCode)?.code;
  const teamSportLabel = SPORTS.find((sport) => sport.code === teamSport)?.label ?? "";
  const teamFormat = matchFormatOption(teamSport, initial.matchFormat)?.code;
  const teamFormatLabel = matchFormatOption(teamSport, initial.matchFormat)?.label ?? "";
  const step1Ready = Boolean(initial.teamName && initial.sportCode && initial.maxPlayers);

  const [formError, setFormError] = useState("");

  // Partner venue state
  const [date, setDate] = useState(savedPartner?.date ?? todayVietnamVenueDate());
  const [venues, setVenues] = useState<PublicVenue[]>([]);
  const [venuesLoading, setVenuesLoading] = useState(true);
  const [venuesError, setVenuesError] = useState("");
  const [venuesRevision, setVenuesRevision] = useState(0);
  const [selectedVenueId, setSelectedVenueId] = useState(savedPartner?.venueId ?? "");
  const [venueDetails, setVenueDetails] = useState<PublicVenueDetails | null>(null);
  const [detailsNow, setDetailsNow] = useState(0);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [detailsRevision, setDetailsRevision] = useState(0);
  const [selectedSlotIds, setSelectedSlotIds] = useState<string[]>(
    savedPartner?.courtSlotIds ?? (savedPartner?.courtSlotId ? [savedPartner.courtSlotId] : []),
  );

  const dateValid = validVenueDate(date);

  useEffect(() => {
    if (!step1Ready) navigate("/tao-doi-1-thong-tin-doi", { replace: true });
  }, [step1Ready, navigate]);

  useEffect(() => {
    if (!step1Ready || !dateValid) return;
    const controller = new AbortController();
    getPublicVenues(
      { date, ...(teamSport ? { sport: teamSport } : {}), ...(teamFormat ? { format: teamFormat } : {}) },
      controller.signal,
    ).then((list) => {
      if (controller.signal.aborted) return;
      setVenues(list);
      setVenuesError("");
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) {
        setVenuesError(cause instanceof Error ? cause.message : "Không thể tải danh sách sân đối tác.");
      }
    }).finally(() => {
      if (!controller.signal.aborted) setVenuesLoading(false);
    });
    return () => controller.abort();
  }, [step1Ready, date, dateValid, teamSport, teamFormat, venuesRevision]);

  useEffect(() => {
    if (!step1Ready || !selectedVenueId || !validVenueDate(date)) return;
    const controller = new AbortController();
    getPublicVenueDetails(selectedVenueId, date, controller.signal).then((details) => {
      if (controller.signal.aborted) return;
      const now = Date.now();
      setVenueDetails(details);
      setDetailsNow(now);
      setDetailsError("");
      setSelectedSlotIds((current) => current.filter((id) => details.slots.some((slot) =>
        slot.id === id && slot.cutoffMinutes !== null &&
        Date.parse(slot.startsAt) - slot.cutoffMinutes * 60_000 > now)));
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) {
        setDetailsError(cause instanceof Error ? cause.message : "Không thể tải khung giờ của sân.");
      }
    }).finally(() => {
      if (!controller.signal.aborted) setDetailsLoading(false);
    });
    return () => controller.abort();
  }, [step1Ready, selectedVenueId, date, detailsRevision]);

  function changeDate(value: string) {
    setDate(value);
    setSelectedSlotIds([]);
    setVenuesLoading(true);
    if (selectedVenueId) {
      setVenueDetails(null);
      setDetailsLoading(true);
    }
  }

  const venuesShownError = !dateValid ? "Ngày thi đấu không hợp lệ." : venuesError;

  const selectedVenue = venues.find((venue) => venue.id === selectedVenueId);
  const bookableSlots = (venueDetails?.slots ?? []).filter((slot) =>
    (!teamFormat || slot.matchFormats.length === 0 || slot.matchFormats.includes(teamFormat)) &&
    slot.cutoffMinutes !== null &&
    Date.parse(slot.startsAt) - slot.cutoffMinutes * 60_000 > detailsNow);
  const selectedSlots = bookableSlots
    .filter((slot) => selectedSlotIds.includes(slot.id))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const firstSlot = selectedSlots[0];
  const lastSlot = selectedSlots[selectedSlots.length - 1];
  const selectionPrice = selectedSlots.reduce((sum, slot) => sum + slot.price, 0);
  const selectedSlotCutoffAt = firstSlot && firstSlot.cutoffMinutes !== null
    ? new Date(Date.parse(firstSlot.startsAt) - firstSlot.cutoffMinutes * 60_000).toISOString()
    : null;

  function toggleSlot(slot: PublicVenueDetails["slots"][number]) {
    setSelectedSlotIds((current) => {
      const chosen = bookableSlots
        .filter((item) => current.includes(item.id))
        .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
      if (chosen.length === 0) return [slot.id];
      // A match plays on one court, so a slot on another court starts a new selection.
      if (chosen.some((item) => item.courtId !== slot.courtId)) return [slot.id];
      if (chosen.some((item) => item.id === slot.id)) {
        return chosen.filter((item) => item.id !== slot.id).map((item) => item.id);
      }
      const next = [...chosen, slot].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
      const contiguous = next.every((item, index) => index === 0 ||
        Date.parse(next[index - 1].endsAt) === Date.parse(item.startsAt));
      // Pick non-adjacent slots as a fresh one-hour selection.
      if (!contiguous) return [slot.id];
      if (next.length > 6) return current;
      return next.map((item) => item.id);
    });
  }
  const selectedVenueName = venueDetails?.name ?? selectedVenue?.name ?? savedPartner?.venueName ?? "";
  const selectedVenueAddress = venueDetails?.address ?? selectedVenue?.address ?? savedPartner?.venueAddress ?? "";

  function continueToFund() {
    setFormError("");
    if (!selectedVenueId || !firstSlot || !lastSlot || !venueDetails) {
      setFormError("Hãy chọn sân đối tác và ít nhất một khung giờ còn trống.");
      return;
    }
    const location: CreateTeamLocationDraft = {
      locationType: "PARTNER_VENUE",
      venueId: selectedVenueId,
      venueName: venueDetails.name,
      venueAddress: venueDetails.address,
      date,
      courtSlotId: firstSlot.id,
      courtSlotIds: selectedSlots.map((slot) => slot.id),
      courtName: firstSlot.courtName,
      sportCode: firstSlot.sportCode,
      startsAt: firstSlot.startsAt,
      endsAt: lastSlot.endsAt,
      price: selectionPrice,
    };
    saveCreateTeamDraft({ location });
    navigate("/tao-doi-3-thiet-lap-quy-chung");
  }

  if (!step1Ready) {
    return <p role="status" className="p-8">Đang chuyển về bước 1...</p>;
  }

  return (
    <div className="flex w-full flex-col items-start bg-neutral-50 min-h-full font-['Be_Vietnam_Pro']">
      <AppHeader mode="player" />
      <main className="flex w-full max-w-[960px] flex-col items-start gap-6 px-8 py-8 mx-auto mobile:px-4">
        <h1 className="w-full text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">
          Tạo đội mới
        </h1>
        <nav className="w-full gap-3 grid grid-cols-4 items-stretch mobile:grid-cols-2 mobile:items-stretch">
          <span className="text-caption font-caption text-neutral-600">1. Thông tin đội</span>
          <span className="text-caption-bold font-caption-bold text-brand-700">2. Sân và thời gian</span>
          <span className="text-caption font-caption text-neutral-600">3. Quỹ chung</span>
          <span className="text-caption font-caption text-neutral-600">4. Xác nhận</span>
        </nav>
        <section className="flex w-full flex-col items-start gap-5 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6" data-layer-name="Step form">
          <h2 className="text-heading-2 font-heading-2 text-default-font">Sân và thời gian</h2>
          <>
              <div className="flex w-full flex-col items-start gap-2">
                <span className={labelClass}>Môn thể thao</span>
                <span className="text-body font-body text-neutral-700">
                  {teamSportLabel || "Chưa chọn"} · đã chọn ở bước 1
                </span>
                {teamFormatLabel && (
                  <span className="text-caption font-caption text-neutral-600">
                    Loại đấu: {teamFormatLabel} · Chỉ hiện sân và khung giờ còn trống hỗ trợ loại đấu này.
                  </span>
                )}
              </div>
              <label className="flex w-full flex-col items-start gap-2">
                <span className={labelClass}>Ngày thi đấu *</span>
                <input type="date" value={date} onChange={(event) => changeDate(event.target.value)} className={inputClass} />
              </label>
              {dateValid && venuesLoading && <p role="status" className="text-body text-neutral-600">Đang tải sân đối tác…</p>}
              {venuesShownError && (
                <p role="alert" className="text-body text-error-700">
                  {venuesShownError}{" "}
                  {dateValid && <button type="button" className="underline" onClick={() => { setVenuesLoading(true); setVenuesRevision((value) => value + 1); }}>Thử lại</button>}
                </p>
              )}
              {!venuesLoading && !venuesShownError && venues.length === 0 && (
                <p role="status" className="text-body text-neutral-600">Không có sân đối tác còn khung giờ trống trong ngày này.</p>
              )}
              {venues.length > 0 && (
                <div className="flex w-full flex-col gap-2">
                  <span className={labelClass}>Chọn sân đối tác *</span>
                  <div className="flex w-full flex-col gap-2">
                    {venues.map((venue) => (
                      <button
                        key={venue.id}
                        type="button"
                        onClick={() => { setSelectedVenueId(venue.id); setSelectedSlotIds([]); setVenueDetails(null); setDetailsLoading(true); }}
                        className={`w-full rounded-md border px-4 py-3 text-left ${selectedVenueId === venue.id ? "border-brand-600 bg-brand-50" : "border-neutral-300 bg-white"}`}
                      >
                        <strong className="block text-body-bold text-default-font">{venue.name}</strong>
                        <span className="block text-caption text-neutral-600">{venue.address} · {venue.areaName}, {venue.city}</span>
                        <span className="block text-caption text-neutral-700">{formatVnd(venue.minPrice)} · {venue.availableSlotCount} khung giờ trống</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {selectedVenueId && (
                <div className="flex w-full flex-col items-start gap-3 rounded-md border border-solid border-brand-600 bg-brand-50 px-4 py-4">
                  <h3 className="w-full text-heading-3 font-heading-3 text-default-font">{selectedVenueName}</h3>
                  <p className="w-full text-body font-body text-neutral-700">{selectedVenueAddress}</p>
                  {detailsLoading && <p role="status" className="text-body text-neutral-600">Đang tải khung giờ…</p>}
                  {detailsError && (
                    <p role="alert" className="text-body text-error-700">
                      {detailsError}{" "}
                      <button type="button" className="underline" onClick={() => { setDetailsLoading(true); setDetailsRevision((value) => value + 1); }}>Thử lại</button>
                    </p>
                  )}
                  {!detailsLoading && !detailsError && venueDetails && venueDetails.slots.length === 0 && (
                    <p role="status" className="text-body text-neutral-600">Sân này không còn khung giờ trống trong ngày đã chọn.</p>
                  )}
                  {!detailsLoading && !detailsError && venueDetails && venueDetails.slots.length > 0 && bookableSlots.length === 0 && (
                    <p role="status" className="text-body text-neutral-600">Các khung giờ còn trống đều đã quá hạn đóng cọc cho trận đấu. Hãy chọn ngày khác.</p>
                  )}
                  {!detailsLoading && !detailsError && bookableSlots.length > 0 && (
                    <div className="flex w-full flex-col gap-2">
                      <p className="text-caption font-caption text-neutral-600">
                        Chọn một hoặc nhiều khung giờ liền nhau trên cùng một sân (tối đa 6 tiếng). Bấm lại để bỏ chọn.
                      </p>
                      <div className="flex w-full flex-wrap gap-2 items-stretch">
                        {bookableSlots.map((slot) => (
                          <button
                            key={slot.id}
                            type="button"
                            aria-pressed={selectedSlotIds.includes(slot.id)}
                            onClick={() => toggleSlot(slot)}
                            className={`rounded-md border px-3 py-2 text-body ${selectedSlotIds.includes(slot.id) ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-300 bg-white text-default-font"}`}
                          >
                            {slot.courtName} · {formatVietnamTime(slot.startsAt)}–{formatVietnamTime(slot.endsAt)} · {formatVnd(slot.price)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {firstSlot && lastSlot && (
                <div className="flex w-full flex-col items-start gap-3 rounded-md border border-solid border-brand-600 bg-brand-50 px-4 py-4">
                  <div className="flex w-full items-start justify-between gap-3">
                    <span className="text-body font-body text-neutral-700">Số khung giờ</span>
                    <span className="text-body-bold font-body-bold text-default-font">{selectedSlots.length} tiếng</span>
                  </div>
                  <div className="flex w-full items-start justify-between gap-3">
                    <span className="text-body font-body text-neutral-700">Giờ bắt đầu</span>
                    <span className="text-body-bold font-body-bold text-default-font">{formatDateDotTime(firstSlot.startsAt)}</span>
                  </div>
                  <div className="flex w-full items-start justify-between gap-3">
                    <span className="text-body font-body text-neutral-700">Giờ kết thúc</span>
                    <span className="text-body-bold font-body-bold text-default-font">{formatDateDotTime(lastSlot.endsAt)}</span>
                  </div>
                  {selectedSlotCutoffAt && (
                    <div className="flex w-full items-start justify-between gap-3">
                      <span className="text-body font-body text-neutral-700">Giữ chỗ tạm thời đến</span>
                      <span className="text-body-bold font-body-bold text-default-font">{formatDateDotTime(selectedSlotCutoffAt)}</span>
                    </div>
                  )}
                  <hr className="w-full border-neutral-200" />
                  <div className="flex w-full items-start justify-between gap-3">
                    <span className="text-body font-body text-default-font">Tổng chi phí thuê sân</span>
                    <span className="text-heading-3 font-heading-3 text-default-font">{formatVnd(selectionPrice)}</span>
                  </div>
                </div>
              )}
              <p className="text-caption font-caption text-neutral-600">
                Đây chưa phải xác nhận đặt sân. Quỹ phải đủ và đối tác sân phải xác nhận trước khi lịch thi đấu được chốt.
              </p>
          </>
          {formError && <p role="alert" className="text-body text-error-700">{formError}</p>}
        </section>
        <div className="flex w-full flex-wrap justify-between gap-3 items-stretch" data-layer-name="Step actions">
          <Button className="mobile:grow mobile:shrink-0 mobile:basis-0" variant="secondary" onClick={() => navigate("/tao-doi-1-thong-tin-doi")}>
            Quay lại
          </Button>
          <Button className="mobile:grow mobile:shrink-0 mobile:basis-0" onClick={continueToFund}>
            Tiếp tục
          </Button>
        </div>
      </main>
      <nav className="w-full items-start border-t border-solid border-neutral-200 bg-white px-2 py-2 hidden grid-cols-4 mobile:grid">
        <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={() => navigate("/kham-pha-doi")}>Khám phá</span>
        <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={() => navigate("/nguoi-choi/doi-cua-toi")}>Đội của tôi</span>
        <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-brand-700 text-center cursor-pointer" onClick={() => navigate("/tao-doi-1-thong-tin-doi")}>Tạo đội</span>
        <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={() => navigate("/nguoi-choi/trung-tam-thong-bao")}>Thông báo</span>
      </nav>
    </div>
  );
}

export default CreateTeamStep2VenueTime;
