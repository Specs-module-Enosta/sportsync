"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  formatVnd,
  formatVietnamTimeRange,
  getOwnerCourts,
  todayVietnamDate,
  vietnamDatePart,
  type OwnerCourt,
} from "@/lib/courts-api";
import {
  bookingPaymentMethodLabel,
  bookingPaymentStatusLabel,
  createGuestBooking,
  formatVietnamDateTime,
  type Booking,
  type GuestPaymentMethod,
  type GuestPaymentStatus,
} from "@/lib/matches-api";
import * as SubframeCore from "@subframe/core";

const PHONE_PATTERN = /^0(3|5|7|8|9)\d{8}$/;

interface FormErrors {
  guestName?: string;
  guestPhone?: string;
  slot?: string;
  note?: string;
}

function formatVietnamDate(dateStr: string): string {
  const date = new Date(`${dateStr}T12:00:00+07:00`);
  if (!Number.isFinite(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);
}

function PartnerBookForGuest() {
  const navigate = useNavigate();
  const today = todayVietnamDate();

  const [courts, setCourts] = useState<OwnerCourt[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const [now, setNow] = useState(() => Date.now());
  const [loadError, setLoadError] = useState("");
  const loading = loadedKey !== reloadKey;
  const initialLoading = loading && courts.length === 0;

  const [selectedVenueId, setSelectedVenueId] = useState("");
  const [selectedCourtId, setSelectedCourtId] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState("");

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<GuestPaymentMethod>("CASH");
  const [paymentStatus, setPaymentStatus] = useState<GuestPaymentStatus>("UNCOLLECTED");

  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getOwnerCourts(controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setCourts(Array.isArray(list) ? list : []);
        setNow(Date.now());
        setLoadError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(err instanceof Error ? err.message : "Không thể tải lịch sân.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(reloadKey);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const activeCourts = courts.filter(
    (court) => court?.status === "ACTIVE" && court.venue?.status === "ACTIVE" && Array.isArray(court.slots),
  );
  const activeVenues = Array.from(
    new Map(activeCourts.map((court) => [court.venue.id, court.venue])).values(),
  );

  const effectiveVenueId = activeVenues.some((venue) => venue.id === selectedVenueId)
    ? selectedVenueId
    : activeVenues[0]?.id ?? "";
  const activeVenue = activeVenues.find((venue) => venue.id === effectiveVenueId) ?? null;

  const venueCourts = activeCourts.filter((court) => court.venue.id === effectiveVenueId);
  const effectiveCourtId = venueCourts.some((court) => court.id === selectedCourtId)
    ? selectedCourtId
    : venueCourts[0]?.id ?? "";
  const selectedCourt = venueCourts.find((court) => court.id === effectiveCourtId) ?? null;

  const availableSlots = selectedCourt
    ? selectedCourt.slots
        .filter((slot) => slot.availability === "AVAILABLE" && Date.parse(slot.startsAt) > now)
        .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    : [];
  const dateOptions = Array.from(new Set(availableSlots.map((slot) => vietnamDatePart(slot.startsAt))));
  const effectiveDate = /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)
    ? selectedDate
    : dateOptions[0] ?? today;
  const daySlots = availableSlots.filter((slot) => vietnamDatePart(slot.startsAt) === effectiveDate);
  const effectiveSlotId = daySlots.some((slot) => slot.id === selectedSlotId)
    ? selectedSlotId
    : daySlots[0]?.id ?? "";
  const selectedSlot = daySlots.find((slot) => slot.id === effectiveSlotId) ?? null;

  function clearFieldError(key: keyof FormErrors) {
    setFieldErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function handleVenueChange(venueId: string) {
    setSelectedVenueId(venueId);
    setSelectedCourtId("");
    setSelectedDate("");
    setSelectedSlotId("");
    setPopoverOpen(false);
    setSubmitError("");
  }

  function handleCourtChange(courtId: string) {
    setSelectedCourtId(courtId);
    setSelectedDate("");
    setSelectedSlotId("");
    setPopoverOpen(false);
    setSubmitError("");
    clearFieldError("slot");
  }

  function handleDateChange(date: string) {
    setSelectedDate(date);
    setSelectedSlotId("");
    setPopoverOpen(false);
    setSubmitError("");
    clearFieldError("slot");
  }

  function handleSlotChange(slotId: string) {
    setSelectedSlotId(slotId);
    setPopoverOpen(false);
    setSubmitError("");
    clearFieldError("slot");
  }

  function resetForm() {
    setGuestName("");
    setGuestPhone("");
    setNote("");
    setPaymentMethod("CASH");
    setPaymentStatus("UNCOLLECTED");
    setSelectedSlotId("");
    setFieldErrors({});
    setSubmitError("");
    setCreatedBooking(null);
    setPopoverOpen(false);
  }

  function validate(): FormErrors {
    const errors: FormErrors = {};
    const name = guestName.trim();
    if (name.length < 2 || name.length > 120) {
      errors.guestName = "Tên khách phải có từ 2 đến 120 ký tự.";
    }
    if (!PHONE_PATTERN.test(guestPhone.trim())) {
      errors.guestPhone = "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 03, 05, 07, 08 hoặc 09.";
    }
    if (!selectedSlot) {
      errors.slot = "Hãy chọn khung giờ còn trống trong tương lai.";
    }
    if (note.trim().length > 500) {
      errors.note = "Ghi chú tối đa 500 ký tự.";
    }
    return errors;
  }

  function handlePopoverOpenChange(next: boolean) {
    if (!next) {
      setPopoverOpen(false);
      return;
    }
    if (submitting) return;
    setSubmitError("");
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setPopoverOpen(false);
      if (errors.guestName) document.getElementById("guest-name")?.focus();
      else if (errors.guestPhone) document.getElementById("guest-phone")?.focus();
      else if (errors.slot) document.getElementById("guest-slot")?.focus();
      else if (errors.note) document.getElementById("guest-note")?.focus();
      return;
    }
    setPopoverOpen(true);
  }

  async function handleConfirm() {
    if (submitting) return;
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0 || !selectedSlot) {
      setPopoverOpen(false);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const trimmedNote = note.trim();
      const booking = await createGuestBooking({
        courtSlotId: selectedSlot.id,
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        ...(trimmedNote ? { note: trimmedNote } : {}),
        paymentMethod,
        paymentStatus,
      });
      setCreatedBooking(booking);
      setPopoverOpen(false);
      setGuestName("");
      setGuestPhone("");
      setNote("");
      setPaymentMethod("CASH");
      setPaymentStatus("UNCOLLECTED");
      setSelectedSlotId("");
      setFieldErrors({});
      setReloadKey((key) => key + 1);
    } catch (err: unknown) {
      setPopoverOpen(false);
      setSubmitError(err instanceof Error ? err.message : "Không thể tạo lượt đặt hộ khách.");
      setReloadKey((key) => key + 1);
    } finally {
      setSubmitting(false);
    }
  }

  const busy = loading || submitting;

  return (
    <div className="flex h-full w-full flex-col items-start bg-[#f2f7fd]">
      <AppHeader mode="partner" />
      <div className="flex w-full items-center justify-end gap-3 bg-white px-8 py-3 mobile:flex-wrap mobile:justify-start mobile:px-4">
        <label htmlFor="guest-venue-top" className="sr-only">
          Chọn cụm sân
        </label>
        <select
          id="guest-venue-top"
          aria-label="Chọn cụm sân"
          className="h-10 max-w-full rounded-lg border border-solid border-neutral-border bg-white px-3 text-body-bold font-body-bold text-default-font outline-none focus-visible:outline-2 focus-visible:outline-brand-600 disabled:text-neutral-500"
          value={effectiveVenueId}
          onChange={(event) => handleVenueChange(event.target.value)}
          disabled={busy || activeVenues.length === 0}
        >
          {activeVenues.length > 0 ? (
            activeVenues.map((venue) => (
              <option key={venue.id} value={venue.id}>
                {venue.name}
              </option>
            ))
          ) : (
            <option value="">Chưa có cụm sân đang hoạt động</option>
          )}
        </select>
        <label htmlFor="guest-date-top" className="sr-only">
          Chọn ngày
        </label>
        <input
          id="guest-date-top"
          aria-label="Chọn ngày"
          type="date"
          min={today}
          className="h-10 rounded-lg border border-solid border-[#dce6f2] bg-white px-3 text-body font-body text-[#5b6b82]"
          value={effectiveDate}
          onChange={(event) => handleDateChange(event.target.value)}
          disabled={busy || availableSlots.length === 0}
        />
        <Button className="h-10" onClick={resetForm}>
          + Đặt sân hộ khách
        </Button>
      </div>

      <main className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-5 px-8 py-7 mobile:px-4">
        <h1 className="w-full text-heading-2 font-heading-2 text-default-font">Đặt sân hộ khách</h1>
        <p className="w-full text-body font-body text-neutral-600 -mt-3">
          {activeVenue
            ? `${activeVenue.name} · ${activeVenue.address}`
            : `Hôm nay · ${formatVietnamDate(today)}`}
        </p>

        {loadError && (
          <div
            role="alert"
            className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-body-bold text-error-800"
          >
            <span>{loadError}</span>
            <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
              Thử lại
            </Button>
          </div>
        )}

        {submitError && !popoverOpen && (
          <div
            role="alert"
            className="w-full rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-body-bold text-error-800"
          >
            {submitError}
          </div>
        )}

        {createdBooking && (
          <section
            role="status"
            aria-live="polite"
            className="flex w-full flex-col gap-3 rounded-lg border border-success-300 bg-success-50 px-5 py-4"
          >
            <h2 className="text-heading-3 font-heading-3 text-success-800">
              Đã ghi nhận lượt đặt hộ khách
            </h2>
            <p className="text-body text-neutral-700">
              <strong>{createdBooking.guestName}</strong> · {createdBooking.guestPhone} ·{" "}
              {createdBooking.venueName}
              {createdBooking.courtName ? ` · ${createdBooking.courtName}` : ""} ·{" "}
              {formatVietnamDateTime(createdBooking.startsAt)}
              {createdBooking.endsAt ? ` – ${formatVietnamDateTime(createdBooking.endsAt)}` : ""}
            </p>
            <p className="text-body text-neutral-700">
              Tổng tiền sân: <strong>{formatVnd(createdBooking.totalPrice)}</strong> ·{" "}
              {bookingPaymentMethodLabel(createdBooking.paymentMethod)} ·{" "}
              {bookingPaymentStatusLabel(createdBooking.paymentStatus)} · Trạng thái:{" "}
              <strong>Đã xác nhận</strong>
            </p>
            <p className="break-all text-caption text-neutral-600">
              Mã lượt đặt: {createdBooking.id}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() =>
                  navigate(`/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(createdBooking.id)}`)
                }
              >
                Xem chi tiết lượt đặt
              </Button>
              <Button variant="secondary" onClick={() => navigate("/doi-tac/quan-ly-luot-dat")}>
                Quản lý lượt đặt
              </Button>
            </div>
          </section>
        )}

        {initialLoading ? (
          <div
            role="status"
            className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600"
          >
            Đang tải lịch sân từ máy chủ...
          </div>
        ) : !loadError && activeVenues.length === 0 ? (
          <div className="flex w-full flex-col items-start gap-3 rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">
            <p>
              Tài khoản của bạn chưa có cụm sân và sân đang hoạt động. Cụm sân cần được quản trị viên duyệt
              trước khi có thể đặt sân hộ khách.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>
                Thông tin cụm sân
              </Button>
              <Button variant="secondary" onClick={() => navigate("/doi-tac/san-bang-gia")}>
                Sân &amp; bảng giá
              </Button>
            </div>
          </div>
        ) : (
          <section className="grid w-full grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-start gap-6 mobile:grid-cols-1 mobile:gap-4">
            <section className="grid min-w-[0px] grow shrink-0 basis-0 grid-cols-2 items-start gap-5 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 mobile:grid-cols-1 mobile:px-4 mobile:py-4">
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 mobile:col-span-1">
                <h2 className="text-heading-3 font-heading-3 text-default-font">Thông tin khách và lịch đặt</h2>
                {loading && (
                  <span role="status" className="text-caption font-caption text-neutral-600">
                    Đang cập nhật lịch trống...
                  </span>
                )}
              </div>

              <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2">
                <label htmlFor="guest-name" className="w-full text-body-bold font-body-bold text-default-font">
                  Tên khách *
                </label>
                <input
                  id="guest-name"
                  className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3] focus-visible:outline-2 focus-visible:outline-brand-600"
                  placeholder="Ví dụ: Nguyễn Minh"
                  value={guestName}
                  onChange={(event) => {
                    setGuestName(event.target.value);
                    clearFieldError("guestName");
                  }}
                  maxLength={120}
                  autoComplete="off"
                  aria-invalid={Boolean(fieldErrors.guestName)}
                  aria-describedby={fieldErrors.guestName ? "guest-name-error" : undefined}
                  type="text"
                />
                {fieldErrors.guestName && (
                  <p id="guest-name-error" role="alert" className="text-caption font-caption text-error-700">
                    {fieldErrors.guestName}
                  </p>
                )}
              </div>

              <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2">
                <label htmlFor="guest-phone" className="w-full text-body-bold font-body-bold text-default-font">
                  Số điện thoại *
                </label>
                <input
                  id="guest-phone"
                  className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3] focus-visible:outline-2 focus-visible:outline-brand-600"
                  placeholder="0901234567"
                  value={guestPhone}
                  onChange={(event) => {
                    setGuestPhone(event.target.value);
                    clearFieldError("guestPhone");
                  }}
                  maxLength={10}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-invalid={Boolean(fieldErrors.guestPhone)}
                  aria-describedby={fieldErrors.guestPhone ? "guest-phone-error" : undefined}
                  type="tel"
                />
                {fieldErrors.guestPhone && (
                  <p id="guest-phone-error" role="alert" className="text-caption font-caption text-error-700">
                    {fieldErrors.guestPhone}
                  </p>
                )}
              </div>

              <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2">
                <label htmlFor="guest-court" className="w-full text-body-bold font-body-bold text-default-font">
                  Sân *
                </label>
                <select
                  id="guest-court"
                  className="w-full rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none focus-visible:outline-2 focus-visible:outline-brand-600 disabled:text-neutral-500"
                  value={effectiveCourtId}
                  onChange={(event) => handleCourtChange(event.target.value)}
                  disabled={busy || venueCourts.length === 0}
                >
                  {venueCourts.length > 0 ? (
                    venueCourts.map((court) => (
                      <option key={court.id} value={court.id}>
                        {court.name} · {court.sport.name}
                      </option>
                    ))
                  ) : (
                    <option value="">Chưa có sân đang hoạt động</option>
                  )}
                </select>
              </div>

              <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2">
                <label htmlFor="guest-date" className="w-full text-body-bold font-body-bold text-default-font">
                  Ngày *
                </label>
                <input
                  id="guest-date"
                  className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none focus-visible:outline-2 focus-visible:outline-brand-600 disabled:text-neutral-500"
                  type="date"
                  min={today}
                  value={effectiveDate}
                  onChange={(event) => handleDateChange(event.target.value)}
                  disabled={busy || availableSlots.length === 0}
                />
              </div>

              <div className="col-span-2 flex grow shrink-0 basis-0 flex-col items-start gap-2 mobile:col-span-1">
                <label htmlFor="guest-slot" className="w-full text-body-bold font-body-bold text-default-font">
                  Khung giờ *
                </label>
                <select
                  id="guest-slot"
                  className="w-full rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none focus-visible:outline-2 focus-visible:outline-brand-600 disabled:text-neutral-500"
                  value={effectiveSlotId}
                  onChange={(event) => handleSlotChange(event.target.value)}
                  disabled={busy || daySlots.length === 0}
                  aria-invalid={Boolean(fieldErrors.slot)}
                  aria-describedby={fieldErrors.slot ? "guest-slot-error" : undefined}
                >
                  {daySlots.length > 0 ? (
                    daySlots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {formatVietnamTimeRange(slot.startsAt, slot.endsAt)} · {formatVnd(slot.price)}
                      </option>
                    ))
                  ) : (
                    <option value="">Không còn khung giờ trống trong ngày này</option>
                  )}
                </select>
                {fieldErrors.slot && (
                  <p id="guest-slot-error" role="alert" className="text-caption font-caption text-error-700">
                    {fieldErrors.slot}
                  </p>
                )}
                {!loading && availableSlots.length === 0 && (
                  <p role="status" className="text-caption font-caption text-neutral-600">
                    {selectedCourt
                      ? "Sân này chưa có khung giờ trống trong tương lai. Hãy chọn sân khác hoặc tạo thêm khung giờ."
                      : "Chưa có sân đang hoạt động trong cụm sân này."}
                  </p>
                )}
                {loading && courts.length === 0 && (
                  <p role="status" className="text-caption font-caption text-neutral-600">
                    Đang tải lịch trống...
                  </p>
                )}
              </div>

              <Button
                className="col-span-2 h-12 grow shrink-0 basis-0 mobile:col-span-1"
                variant="secondary"
                disabled={busy}
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Làm mới lịch trống
              </Button>
            </section>

            <section className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-5 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4">
              <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                Xác nhận lượt đặt trực tiếp
              </h2>
              {selectedSlot && selectedCourt ? (
                <p className="w-full text-body font-body text-success-800">
                  Khung giờ còn trống · {selectedCourt.name} ·{" "}
                  {formatVietnamDate(effectiveDate)} ·{" "}
                  {formatVietnamTimeRange(selectedSlot.startsAt, selectedSlot.endsAt)} · Tổng tiền sân{" "}
                  {formatVnd(selectedSlot.price)}
                </p>
              ) : (
                <p className="w-full text-body font-body text-neutral-600">
                  Chưa có khung giờ trống được chọn. Hãy chọn sân và ngày có khung giờ còn trống.
                </p>
              )}

              <div className="flex w-full flex-col items-start gap-2">
                <label
                  htmlFor="guest-payment-method"
                  className="w-full text-body-bold font-body-bold text-default-font"
                >
                  Hình thức thanh toán tại sân *
                </label>
                <select
                  id="guest-payment-method"
                  className="w-full rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none focus-visible:outline-2 focus-visible:outline-brand-600"
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value as GuestPaymentMethod)}
                >
                  <option value="CASH">Tiền mặt</option>
                  <option value="BANK_TRANSFER">Chuyển khoản</option>
                </select>
              </div>

              <div className="flex w-full flex-col items-start gap-2">
                <label
                  htmlFor="guest-payment-status"
                  className="w-full text-body-bold font-body-bold text-default-font"
                >
                  Trạng thái thu tiền *
                </label>
                <select
                  id="guest-payment-status"
                  className="w-full rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none focus-visible:outline-2 focus-visible:outline-brand-600"
                  value={paymentStatus}
                  onChange={(event) => setPaymentStatus(event.target.value as GuestPaymentStatus)}
                >
                  <option value="UNCOLLECTED">Chưa thu tiền</option>
                  <option value="COLLECTED">Đã thu tiền</option>
                </select>
              </div>

              <div className="flex w-full flex-col items-start gap-2">
                <label htmlFor="guest-note" className="w-full text-body-bold font-body-bold text-default-font">
                  Ghi chú
                </label>
                <textarea
                  id="guest-note"
                  className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3] focus-visible:outline-2 focus-visible:outline-brand-600"
                  placeholder="Ví dụ: Khách đặt qua điện thoại"
                  rows={3}
                  maxLength={500}
                  value={note}
                  onChange={(event) => {
                    setNote(event.target.value);
                    clearFieldError("note");
                  }}
                  aria-invalid={Boolean(fieldErrors.note)}
                  aria-describedby={fieldErrors.note ? "guest-note-error" : undefined}
                />
                <span className="text-caption font-caption text-neutral-500">{note.trim().length}/500</span>
                {fieldErrors.note && (
                  <p id="guest-note-error" role="alert" className="text-caption font-caption text-error-700">
                    {fieldErrors.note}
                  </p>
                )}
              </div>

              <p className="w-full text-caption font-caption text-neutral-600">
                Lượt đặt trực tiếp không tạo quỹ chung. Chủ sân tự ghi nhận tiền mặt/chuyển khoản ngoài hệ
                thống; hệ thống không tự động thu hay hoàn tiền.
              </p>

              <SubframeCore.Popover.Root open={popoverOpen} onOpenChange={handlePopoverOpenChange}>
                <SubframeCore.Popover.Trigger asChild={true}>
                  <Button className="h-12 w-full flex-none" disabled={busy || !selectedSlot}>
                    {submitting ? "Đang xác nhận..." : "Xác nhận đặt hộ khách"}
                  </Button>
                </SubframeCore.Popover.Trigger>
                <SubframeCore.Popover.Portal>
                  <SubframeCore.Popover.Content
                    side="bottom"
                    align="start"
                    sideOffset={4}
                    asChild={true}
                  >
                    <div className="flex w-[320px] max-w-[calc(100vw-32px)] flex-none flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-4 py-4 shadow-lg shrink">
                      <h3 className="w-full text-heading-3 font-heading-3 text-default-font">
                        Xác nhận đặt sân trực tiếp
                      </h3>
                      {selectedSlot && selectedCourt && (
                        <div className="flex w-full flex-col gap-1 text-caption font-caption text-neutral-700">
                          <p>
                            <strong>{guestName.trim()}</strong> · {guestPhone.trim()}
                          </p>
                          <p>
                            {selectedCourt.name} · {activeVenue?.name}
                          </p>
                          <p>
                            {formatVietnamDate(effectiveDate)} ·{" "}
                            {formatVietnamTimeRange(selectedSlot.startsAt, selectedSlot.endsAt)}
                          </p>
                          <p>
                            {formatVnd(selectedSlot.price)} · {bookingPaymentMethodLabel(paymentMethod)} ·{" "}
                            {bookingPaymentStatusLabel(paymentStatus)}
                          </p>
                          {note.trim() && <p className="break-words">Ghi chú: {note.trim()}</p>}
                        </div>
                      )}
                      <p className="w-full text-caption font-caption text-neutral-600">
                        Lượt đặt sẽ được ghi nhận ở trạng thái Đã xác nhận ngay sau khi gửi. Không có bước
                        duyệt/từ chối và không tự động hoàn tiền.
                      </p>
                      {submitError && (
                        <p role="alert" className="w-full text-caption font-caption text-error-700">
                          {submitError}
                        </p>
                      )}
                      <div className="flex w-full gap-2">
                        <Button
                          className="h-10 grow"
                          disabled={submitting || busy}
                          onClick={handleConfirm}
                        >
                          {submitting ? "Đang xử lý..." : "Xác nhận đặt"}
                        </Button>
                        <Button
                          className="h-10"
                          variant="secondary"
                          disabled={submitting}
                          onClick={() => setPopoverOpen(false)}
                        >
                          Hủy
                        </Button>
                      </div>
                    </div>
                  </SubframeCore.Popover.Content>
                </SubframeCore.Popover.Portal>
              </SubframeCore.Popover.Root>
            </section>
          </section>
        )}
      </main>
    </div>
  );
}

export default PartnerBookForGuest;
