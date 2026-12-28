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
  type PublicVenueSport,
} from "@/lib/public-venues-api";
import {
  formatVietnamTime,
  type MatchSportCode,
} from "@/lib/matches-api";
import {
  formatDateDotTime,
  readCreateTeamDraft,
  saveCreateTeamDraft,
  type CreateTeamLocationDraft,
} from "@/lib/create-team-draft";

const SPORTS: { code: MatchSportCode; label: string }[] = [
  { code: "FOOTBALL", label: "Bóng đá" },
  { code: "BADMINTON", label: "Cầu lông" },
  { code: "PICKLEBALL", label: "Pickleball" },
];
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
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
  const savedManual = saved?.locationType === "MANUAL" ? saved : undefined;
  const teamSport = SPORTS.find((sport) => sport.code === initial.sportCode)?.code;
  const savedPartnerSport = SPORTS.find((sport) => sport.code === savedPartner?.sportCode)?.code;
  const step1Ready = Boolean(initial.teamName && initial.sportCode && initial.maxPlayers);

  const [mode, setMode] = useState<"PARTNER_VENUE" | "MANUAL">(
    saved?.locationType === "MANUAL" ? "MANUAL" : "PARTNER_VENUE",
  );
  const [formError, setFormError] = useState("");

  // Partner venue state
  const [date, setDate] = useState(savedPartner?.date ?? todayVietnamVenueDate());
  const [sportFilter, setSportFilter] = useState<"" | PublicVenueSport>(
    savedPartnerSport ?? teamSport ?? "",
  );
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
  const [selectedSlotId, setSelectedSlotId] = useState(savedPartner?.courtSlotId ?? "");

  // Manual location state
  const [manualSport, setManualSport] = useState<MatchSportCode>(
    savedManual?.sportCode ?? teamSport ?? "FOOTBALL",
  );
  const [manualName, setManualName] = useState(savedManual?.locationName ?? "");
  const [manualAddress, setManualAddress] = useState(savedManual?.locationAddress ?? "");
  const [manualDate, setManualDate] = useState(savedManual?.date ?? todayVietnamVenueDate());
  const [startTime, setStartTime] = useState(savedManual?.startTime ?? "18:00");
  const [endTime, setEndTime] = useState(savedManual?.endTime ?? "19:00");
  const [courtPrice, setCourtPrice] = useState(savedManual ? String(savedManual.courtPrice) : "200000");

  const dateValid = validVenueDate(date);

  useEffect(() => {
    if (!step1Ready) navigate("/tao-doi-1-thong-tin-doi", { replace: true });
  }, [step1Ready, navigate]);

  useEffect(() => {
    if (!step1Ready || mode !== "PARTNER_VENUE" || !dateValid) return;
    const controller = new AbortController();
    getPublicVenues(
      { date, ...(sportFilter ? { sport: sportFilter } : {}) },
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
  }, [step1Ready, mode, date, dateValid, sportFilter, venuesRevision]);

  useEffect(() => {
    if (!step1Ready || mode !== "PARTNER_VENUE" || !selectedVenueId || !validVenueDate(date)) return;
    const controller = new AbortController();
    getPublicVenueDetails(selectedVenueId, date, controller.signal).then((details) => {
      if (controller.signal.aborted) return;
      const now = Date.now();
      setVenueDetails(details);
      setDetailsNow(now);
      setDetailsError("");
      setSelectedSlotId((current) => details.slots.some((slot) =>
        slot.id === current && slot.cutoffMinutes !== null &&
        Date.parse(slot.startsAt) - slot.cutoffMinutes * 60_000 > now) ? current : "");
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) {
        setDetailsError(cause instanceof Error ? cause.message : "Không thể tải khung giờ của sân.");
      }
    }).finally(() => {
      if (!controller.signal.aborted) setDetailsLoading(false);
    });
    return () => controller.abort();
  }, [step1Ready, mode, selectedVenueId, date, detailsRevision]);

  function changeDate(value: string) {
    setDate(value);
    setSelectedSlotId("");
    setVenuesLoading(true);
    if (selectedVenueId) {
      setVenueDetails(null);
      setDetailsLoading(true);
    }
  }

  function changeSportFilter(value: "" | PublicVenueSport) {
    setSportFilter(value);
    setVenuesLoading(true);
  }

  const venuesShownError = !dateValid ? "Ngày thi đấu không hợp lệ." : venuesError;

  const selectedVenue = venues.find((venue) => venue.id === selectedVenueId);
  const bookableSlots = (venueDetails?.slots ?? []).filter((slot) =>
    slot.cutoffMinutes !== null &&
    Date.parse(slot.startsAt) - slot.cutoffMinutes * 60_000 > detailsNow);
  const selectedSlot = bookableSlots.find((slot) => slot.id === selectedSlotId);
  const selectedSlotCutoffAt = selectedSlot && selectedSlot.cutoffMinutes !== null
    ? new Date(Date.parse(selectedSlot.startsAt) - selectedSlot.cutoffMinutes * 60_000).toISOString()
    : null;
  const selectedVenueName = venueDetails?.name ?? selectedVenue?.name ?? savedPartner?.venueName ?? "";
  const selectedVenueAddress = venueDetails?.address ?? selectedVenue?.address ?? savedPartner?.venueAddress ?? "";

  function continueToFund() {
    setFormError("");
    let location: CreateTeamLocationDraft;
    if (mode === "PARTNER_VENUE") {
      if (!selectedVenueId || !selectedSlot || !venueDetails) {
        setFormError("Hãy chọn sân đối tác và một khung giờ còn trống.");
        return;
      }
      location = {
        locationType: "PARTNER_VENUE",
        venueId: selectedVenueId,
        venueName: venueDetails.name,
        venueAddress: venueDetails.address,
        date,
        courtSlotId: selectedSlot.id,
        courtName: selectedSlot.courtName,
        sportCode: selectedSlot.sportCode,
        startsAt: selectedSlot.startsAt,
        endsAt: selectedSlot.endsAt,
        price: selectedSlot.price,
      };
    } else {
      const name = manualName.trim();
      const address = manualAddress.trim();
      const price = Number(courtPrice);
      if (name.length < 2 || name.length > 120) {
        setFormError("Tên địa điểm phải từ 2 đến 120 ký tự.");
        return;
      }
      if (address.length < 2 || address.length > 300) {
        setFormError("Địa chỉ phải từ 2 đến 300 ký tự.");
        return;
      }
      if (!validVenueDate(manualDate)) {
        setFormError("Ngày thi đấu không hợp lệ.");
        return;
      }
      if (!TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(endTime)) {
        setFormError("Giờ bắt đầu và kết thúc không hợp lệ.");
        return;
      }
      if (!Number.isInteger(price) || price <= 0 || price > 2_147_483_647) {
        setFormError("Tiền sân phải là số nguyên dương.");
        return;
      }
      const startsAt = new Date(`${manualDate}T${startTime}:00+07:00`);
      const endsAt = new Date(`${manualDate}T${endTime}:00+07:00`);
      if (endsAt <= startsAt) {
        setFormError("Giờ kết thúc phải sau giờ bắt đầu.");
        return;
      }
      if (startsAt <= new Date()) {
        setFormError("Thời gian bắt đầu phải ở tương lai.");
        return;
      }
      location = {
        locationType: "MANUAL",
        sportCode: manualSport,
        locationName: name,
        locationAddress: address,
        date: manualDate,
        startTime,
        endTime,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        courtPrice: price,
      };
    }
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
          <div className="grid w-full grid-cols-2 gap-2 mobile:grid-cols-1" role="tablist" aria-label="Hình thức chọn địa điểm">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "PARTNER_VENUE"}
              onClick={() => { setMode("PARTNER_VENUE"); setFormError(""); }}
              className={`rounded-lg border px-4 py-3 text-left text-body-bold ${mode === "PARTNER_VENUE" ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-300 bg-white text-neutral-700"}`}
            >
              Sân đối tác
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "MANUAL"}
              onClick={() => { setMode("MANUAL"); setFormError(""); }}
              className={`rounded-lg border px-4 py-3 text-left text-body-bold ${mode === "MANUAL" ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-300 bg-white text-neutral-700"}`}
            >
              Địa điểm nhập tay
            </button>
          </div>

          {mode === "PARTNER_VENUE" ? (
            <>
              <div className="grid w-full grid-cols-2 gap-4 mobile:grid-cols-1">
                <label className="flex flex-col items-start gap-2">
                  <span className={labelClass}>Ngày thi đấu *</span>
                  <input type="date" value={date} onChange={(event) => changeDate(event.target.value)} className={inputClass} />
                </label>
                <label className="flex flex-col items-start gap-2">
                  <span className={labelClass}>Môn thể thao</span>
                  <select value={sportFilter} onChange={(event) => changeSportFilter(event.target.value as "" | PublicVenueSport)} className={inputClass}>
                    <option value="">Tất cả môn</option>
                    {SPORTS.map((sport) => <option key={sport.code} value={sport.code}>{sport.label}</option>)}
                  </select>
                </label>
              </div>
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
                        onClick={() => { setSelectedVenueId(venue.id); setSelectedSlotId(""); setVenueDetails(null); setDetailsLoading(true); }}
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
                    <div className="flex w-full flex-wrap gap-2 items-stretch">
                      {bookableSlots.map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`rounded-md border px-3 py-2 text-body ${selectedSlotId === slot.id ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-300 bg-white text-default-font"}`}
                        >
                          {slot.courtName} · {formatVietnamTime(slot.startsAt)}–{formatVietnamTime(slot.endsAt)} · {formatVnd(slot.price)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {selectedSlot && (
                <div className="flex w-full flex-col items-start gap-3 rounded-md border border-solid border-brand-600 bg-brand-50 px-4 py-4">
                  <div className="flex w-full items-start justify-between gap-3">
                    <span className="text-body font-body text-neutral-700">Giờ bắt đầu</span>
                    <span className="text-body-bold font-body-bold text-default-font">{formatDateDotTime(selectedSlot.startsAt)}</span>
                  </div>
                  <div className="flex w-full items-start justify-between gap-3">
                    <span className="text-body font-body text-neutral-700">Giờ kết thúc</span>
                    <span className="text-body-bold font-body-bold text-default-font">{formatDateDotTime(selectedSlot.endsAt)}</span>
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
                    <span className="text-heading-3 font-heading-3 text-default-font">{formatVnd(selectedSlot.price)}</span>
                  </div>
                </div>
              )}
              <p className="text-caption font-caption text-neutral-600">
                Đây chưa phải xác nhận đặt sân. Quỹ phải đủ và đối tác sân phải xác nhận trước khi lịch thi đấu được chốt.
              </p>
            </>
          ) : (
            <>
              <div className="grid w-full grid-cols-2 gap-4 mobile:grid-cols-1">
                <label className="flex flex-col items-start gap-2">
                  <span className={labelClass}>Môn thể thao *</span>
                  <select value={manualSport} onChange={(event) => setManualSport(event.target.value as MatchSportCode)} className={inputClass}>
                    {SPORTS.map((sport) => <option key={sport.code} value={sport.code}>{sport.label}</option>)}
                  </select>
                </label>
                <label className="flex flex-col items-start gap-2">
                  <span className={labelClass}>Ngày thi đấu *</span>
                  <input type="date" value={manualDate} onChange={(event) => setManualDate(event.target.value)} className={inputClass} />
                </label>
              </div>
              <label className="flex w-full flex-col items-start gap-2">
                <span className={labelClass}>Tên địa điểm *</span>
                <input type="text" maxLength={120} value={manualName} onChange={(event) => setManualName(event.target.value)} placeholder="Ví dụ: Sân bóng đá Tuyên Sơn" className={inputClass} />
              </label>
              <label className="flex w-full flex-col items-start gap-2">
                <span className={labelClass}>Địa chỉ *</span>
                <input type="text" maxLength={300} value={manualAddress} onChange={(event) => setManualAddress(event.target.value)} placeholder="Số nhà, đường, phường, thành phố" className={inputClass} />
              </label>
              <div className="grid w-full grid-cols-3 gap-4 mobile:grid-cols-1">
                <label className="flex flex-col items-start gap-2">
                  <span className={labelClass}>Giờ bắt đầu *</span>
                  <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} className={inputClass} />
                </label>
                <label className="flex flex-col items-start gap-2">
                  <span className={labelClass}>Giờ kết thúc *</span>
                  <input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} className={inputClass} />
                </label>
                <label className="flex flex-col items-start gap-2">
                  <span className={labelClass}>Tiền sân (VND) *</span>
                  <input type="number" min="1" step="1000" value={courtPrice} onChange={(event) => setCourtPrice(event.target.value)} className={inputClass} />
                </label>
              </div>
              <p className="text-caption font-caption text-neutral-600">
                Trận tại địa điểm nhập tay không cần đối tác duyệt sân. Tiền cọc mỗi thành viên và hạn đóng cọc do cấu hình môn quyết định.
              </p>
            </>
          )}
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
