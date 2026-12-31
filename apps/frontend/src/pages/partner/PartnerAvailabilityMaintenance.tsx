"use client";

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  ensureOwnerWeekSlots,
  formatVnd,
  formatVietnamTimeRange,
  getOwnerCourts,
  lockCourtSlot,
  removeCourtSlot,
  todayVietnamDate,
  updateCourt,
  updateCourtSlot,
  unlockCourtSlot,
  vietnamDatePart,
  type OwnerCourt,
  type OwnerCourtSlot,
} from "@/lib/courts-api";

type CalendarView = "day" | "week" | "month";

const LOCK_REASON = "Chủ sân khóa khung giờ";

function slotStatusLabel(slot: OwnerCourtSlot): string {
  if (slot.availability === "BOOKED") return "Đã đặt";
  if (slot.outsideOpeningHours) return "Đóng cửa";
  if (slot.availability === "LOCKED") return "Đã khóa";
  return "Trống";
}

interface EnrichedSlot extends OwnerCourtSlot {
  courtId: string;
  courtName: string;
  sportName: string;
  sportCode: string;
  venueName: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i); // 00:00 -> 24:00
function isHourClosed(court: OwnerCourt | undefined, hour: number): boolean {
  if (!court) return true;
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  return (hour + 1) * 60 <= minutes(court.venue.openTime) || hour * 60 >= minutes(court.venue.closeTime);
}
const WEEKDAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function toDateObj(dateStr: string): Date {
  return new Date(`${dateStr}T12:00:00+07:00`);
}

function toIsoDate(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
}

function addDays(dateStr: string, delta: number): string {
  const d = toDateObj(dateStr);
  return toIsoDate(new Date(d.getTime() + delta * 24 * 60 * 60 * 1000));
}

function addMonths(dateStr: string, delta: number): string {
  const [y, m] = dateStr.split("-").map(Number);
  const next = new Date(Date.UTC(y!, m! - 1 + delta, 1, 5, 0, 0));
  return toIsoDate(next);
}

function startOfWeekMonday(dateStr: string): string {
  const d = toDateObj(dateStr);
  const dow = d.getUTCDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  return addDays(dateStr, diff);
}

function getWeekDates(anchorDate: string): string[] {
  const monday = startOfWeekMonday(anchorDate);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

function getMonthGridDates(anchorDate: string): Array<{ dateStr: string; inMonth: boolean }> {
  const [y, m] = anchorDate.split("-").map(Number);
  const firstDayStr = `${y}-${String(m).padStart(2, "0")}-01`;
  const gridStart = startOfWeekMonday(firstDayStr);
  return Array.from({ length: 42 }, (_, i) => {
    const dateStr = addDays(gridStart, i);
    const inMonth = dateStr.startsWith(`${y}-${String(m).padStart(2, "0")}-`);
    return { dateStr, inMonth };
  });
}

function vietnamHour(iso: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    hour12: false,
    timeZone: "Asia/Ho_Chi_Minh",
  }).formatToParts(new Date(iso));
  return Number(parts.find((p) => p.type === "hour")?.value ?? "0");
}

function formatShortPrice(price: string | number): string {
  const n = Number(price);
  if (!Number.isFinite(n)) return "";
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return `${n}đ`;
}

function formatDayHeader(dateStr: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(toDateObj(dateStr));
}

function formatDayShort(dateStr: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(toDateObj(dateStr));
}

function sportBadgeClass(code: string): string {
  switch (code.toUpperCase()) {
    case "FOOTBALL":
      return "bg-emerald-100 text-emerald-800";
    case "BADMINTON":
      return "bg-sky-100 text-sky-800";
    case "PICKLEBALL":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-neutral-100 text-neutral-700";
  }
}

function PartnerAvailabilityMaintenance() {
  const navigate = useNavigate();
  const today = todayVietnamDate();

  const [courts, setCourts] = useState<OwnerCourt[]>([]);
  const [venueFilter, setVenueFilter] = useState<string>("ALL");
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [selectedCourtId, setSelectedCourtId] = useState<string>("ALL");
  const [view, setView] = useState<CalendarView>("day");
  const [anchorDate, setAnchorDate] = useState(today);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const [now, setNow] = useState(() => Date.now());
  const loading = loadedKey !== reloadKey;
  const ensuredRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const [editingSlotKey, setEditingSlotKey] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const dates = view === "day"
      ? [anchorDate, anchorDate]
      : view === "week"
        ? [getWeekDates(anchorDate)[0]!, getWeekDates(anchorDate)[6]!]
        : (() => {
            const cells = getMonthGridDates(anchorDate);
            return [cells[0]!.dateStr, cells[cells.length - 1]!.dateStr];
          })();
    const range = { from: dates[0], to: dates[1] };
    getOwnerCourts(controller.signal, range)
      .then((list) => {
        if (controller.signal.aborted) return;
        setCourts(list);
        setError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Không thể tải lịch sân.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(reloadKey);
      });
    if (!ensuredRef.current) {
      void ensureOwnerWeekSlots(controller.signal)
        .then(() => {
          ensuredRef.current = true;
          return getOwnerCourts(controller.signal, range);
        })
        .then((list) => {
          if (!controller.signal.aborted) setCourts(list);
        })
        .catch(() => undefined);
    }
    return () => controller.abort();
  }, [reloadKey, anchorDate, view]);

  // Distinct venues & sports owned by this partner
  const venues = Array.from(
    new Map(courts.map((c) => [c.venue.id, c.venue])).values(),
  );
  const sports = Array.from(
    new Map(courts.map((c) => [c.sport.code, c.sport])).values(),
  );

  // Courts matching Venue + Sport filters
  const filteredCourts = courts.filter((c) => {
    if (venueFilter !== "ALL" && c.venue.id !== venueFilter) return false;
    if (sportFilter !== "ALL" && c.sport.code !== sportFilter) return false;
    return true;
  });

  // Active courts shown on the calendar (either 1 specific court or ALL filtered courts)
  const activeCourts =
    selectedCourtId === "ALL"
      ? filteredCourts
      : filteredCourts.filter((c) => c.id === selectedCourtId);

  const singleCourt = activeCourts.length === 1 && selectedCourtId !== "ALL" ? activeCourts[0]! : null;

  // Flatten and index upcoming/active slots across activeCourts by YYYY-MM-DD.
  // Past unbooked/locked slots disappear automatically once real time passes startsAt;
  // booked slots remain visible while the match is in progress and disappear after endsAt.
  const slotsByDate = new Map<string, EnrichedSlot[]>();
  for (const court of activeCourts) {
    for (const slot of court.slots) {
      const cutoffMs = slot.availability === "BOOKED"
        ? Date.parse(slot.endsAt)
        : Date.parse(slot.startsAt);
      if (Number.isFinite(cutoffMs) && cutoffMs <= now) continue;
      const dKey = vietnamDatePart(slot.startsAt);
      const list = slotsByDate.get(dKey) ?? [];
      list.push({
        ...slot,
        courtId: court.id,
        courtName: court.name,
        sportName: court.sport.name,
        sportCode: court.sport.code,
        venueName: court.venue.name,
      });
      slotsByDate.set(dKey, list);
    }
  }
  for (const list of slotsByDate.values()) {
    list.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  }

  const weekDates = getWeekDates(anchorDate);
  const monthCells = getMonthGridDates(anchorDate);
  const daySlots = slotsByDate.get(anchorDate) ?? [];

  function handleNavigatePeriod(direction: -1 | 1) {
    if (view === "day") setAnchorDate((d) => addDays(d, direction));
    else if (view === "week") setAnchorDate((d) => addDays(d, direction * 7));
    else setAnchorDate((d) => addMonths(d, direction));
  }

  function periodTitle(): string {
    if (view === "day") return formatDayHeader(anchorDate);
    if (view === "week") {
      return `Tuần ${formatDayShort(weekDates[0]!)} – ${formatDayShort(weekDates[6]!)}/${weekDates[6]!.slice(0, 4)}`;
    }
    const [y, m] = anchorDate.split("-");
    return `Tháng ${Number(m)} / ${y}`;
  }

  async function handleSaveSlotPrice(slot: EnrichedSlot) {
    const priceNum = Number(editingPrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError("Giá slot phải là số dương hợp lệ.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateCourtSlot(slot.courtId, slot.id, { price: priceNum });
      setEditingSlotKey(null);
      setNotice(`Đã cập nhật giá khung giờ cho ${slot.courtName}.`);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể sửa giá khung giờ.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveSlot(slot: EnrichedSlot) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await removeCourtSlot(slot.courtId, slot.id);
      setNotice(`Đã xóa khung giờ trống của ${slot.courtName}.`);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể xóa khung giờ.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleSlotLock(slot: EnrichedSlot) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (slot.availability === "LOCKED") {
        await unlockCourtSlot(slot.courtId, slot.id);
        setNotice(`Đã mở khóa khung giờ của ${slot.courtName}.`);
      } else {
        await lockCourtSlot(slot.courtId, slot.id, { reason: LOCK_REASON });
        setNotice(`Đã khóa khung giờ của ${slot.courtName}.`);
      }
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể đổi trạng thái khóa khung giờ.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleCourtMaintenance(court: OwnerCourt) {
    const nextStatus = court.status === "MAINTENANCE" ? "ACTIVE" : "MAINTENANCE";
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateCourt(court.id, { status: nextStatus });
      setNotice(
        nextStatus === "MAINTENANCE"
          ? `Đã chuyển ${court.name} sang trạng thái bảo trì.`
          : `Đã mở lại hoạt động cho ${court.name}.`,
      );
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể đổi trạng thái bảo trì sân.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full min-h-screen w-full flex-col items-start bg-[#f2f7fd]">
      <AppHeader mode="partner" />

      <main className="mx-auto flex w-full max-w-[1400px] flex-col items-start gap-5 px-6 py-6 mobile:px-4">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-heading-2 font-heading-2 text-default-font">
                Lịch đa sân &amp; khung giờ trống
              </h1>
              <span className="rounded-full border border-success-300 bg-success-50 px-3 py-1 text-caption-bold text-success-800">
                Tự động mở lịch 30 ngày · Khung 30 phút
              </span>
            </div>
            <p className="text-body font-body text-neutral-600">
              Hệ thống tự động sinh khung giờ 30 phút theo giờ hoạt động của cụm sân cho 30 ngày tới. Mặc định 00:00–24:00; ngoài giờ đóng cửa sẽ khóa.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-caption">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-sm border border-success-300 bg-success-100" />
              Trống
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-sm border border-brand-300 bg-brand-100" />
              Đã đặt
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-sm border border-warning-300 bg-warning-100" />
              Đã khóa
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-sm border border-neutral-300 bg-neutral-100" />
              Chưa mở
            </span>
          </div>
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
            Đang tải danh sách sân và lịch khung giờ...
          </div>
        ) : courts.length === 0 ? (
          <div className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-700">
            Chưa có sân con nào thuộc tài khoản của bạn để xem lịch.
          </div>
        ) : (
          <>
            {/* Multi-Venue + Multi-Sport + Multi-Court Filter Bar */}
            <section className="flex w-full flex-col gap-3 rounded-xl border border-solid border-neutral-border bg-white p-4">
              <div className="flex flex-wrap items-center gap-3">
                {venues.length > 1 && (
                  <select
                    aria-label="Lọc cụm sân"
                    className="h-9 rounded-lg border border-neutral-300 bg-white px-3 text-body-bold text-default-font"
                    value={venueFilter}
                    onChange={(e) => {
                      setVenueFilter(e.target.value);
                      setSelectedCourtId("ALL");
                    }}
                  >
                    <option value="ALL">Tất cả cụm sân ({venues.length})</option>
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant={sportFilter === "ALL" ? "primary" : "secondary"}
                    onClick={() => {
                      setSportFilter("ALL");
                      setSelectedCourtId("ALL");
                    }}
                  >
                    Tất cả môn ({courts.filter((c) => venueFilter === "ALL" || c.venue.id === venueFilter).length})
                  </Button>
                  {sports.map((sport) => {
                    const count = courts.filter(
                      (c) =>
                        c.sport.code === sport.code &&
                        (venueFilter === "ALL" || c.venue.id === venueFilter),
                    ).length;
                    return (
                      <Button
                        key={sport.code}
                        variant={sportFilter === sport.code ? "primary" : "secondary"}
                        onClick={() => {
                          setSportFilter(sport.code);
                          setSelectedCourtId("ALL");
                        }}
                      >
                        {sport.name} ({count})
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-neutral-border pt-3">
                <Button
                  variant={selectedCourtId === "ALL" ? "primary" : "secondary"}
                  onClick={() => setSelectedCourtId("ALL")}
                >
                  Xem tất cả sân ({filteredCourts.length})
                </Button>
                {filteredCourts.map((court) => (
                  <Button
                    key={court.id}
                    variant={selectedCourtId === court.id ? "primary" : "secondary"}
                    onClick={() => setSelectedCourtId(court.id)}
                  >
                    {court.name} · {court.sport.name}
                  </Button>
                ))}
              </div>
            </section>

            <section className="grid w-full grid-cols-[minmax(0,1fr)_330px] items-start gap-6 mobile:grid-cols-1">
              {/* Calendar Card */}
              <section className="flex min-w-0 flex-col gap-4 rounded-xl border border-solid border-neutral-border bg-white p-5 mobile:p-3">
                {/* Calendar Toolbar */}
                <div className="flex w-full flex-wrap items-center justify-between gap-3 border-b border-neutral-border pb-4">
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" onClick={() => handleNavigatePeriod(-1)}>
                      ‹ Trước
                    </Button>
                    <Button variant="secondary" onClick={() => setAnchorDate(today)}>
                      Hôm nay
                    </Button>
                    <Button variant="secondary" onClick={() => handleNavigatePeriod(1)}>
                      Sau ›
                    </Button>
                  </div>

                  <h2 className="text-heading-3 font-heading-3 capitalize text-default-font">
                    {periodTitle()}
                  </h2>

                  <div className="flex items-center gap-1 rounded-lg border border-neutral-border bg-neutral-50 p-1">
                    <Button
                      variant={view === "day" ? "primary" : "secondary"}
                      onClick={() => setView("day")}
                    >
                      Ngày
                    </Button>
                    <Button
                      variant={view === "week" ? "primary" : "secondary"}
                      onClick={() => setView("week")}
                    >
                      Tuần
                    </Button>
                    <Button
                      variant={view === "month" ? "primary" : "secondary"}
                      onClick={() => setView("month")}
                    >
                      Tháng
                    </Button>
                  </div>
                </div>

                {/* DAY VIEW: Multi-Court Resource Matrix when viewing multiple courts, or Detailed Single-Court List */}
                {view === "day" && (
                  activeCourts.length > 1 ? (
                    <div className="w-full overflow-x-auto">
                      <div
                        className="rounded-lg border border-neutral-border"
                        style={{ minWidth: `${Math.max(640, 72 + activeCourts.length * 145)}px` }}
                      >
                        <div
                          className="grid border-b border-neutral-border bg-neutral-50"
                          style={{
                            gridTemplateColumns: `68px repeat(${activeCourts.length}, minmax(135px, 1fr))`,
                          }}
                        >
                          <div className="p-2 text-center text-caption-bold text-neutral-500">Giờ</div>
                          {activeCourts.map((court) => {
                            const cSlots = daySlots.filter((s) => s.courtId === court.id);
                            const avail = cSlots.filter((s) => s.availability === "AVAILABLE").length;
                            return (
                              <button
                                key={court.id}
                                type="button"
                                onClick={() => setSelectedCourtId(court.id)}
                                className="cursor-pointer border-l border-neutral-border p-2 text-center transition hover:bg-brand-50"
                              >
                                <div className="text-caption-bold text-default-font">{court.name}</div>
                                <div className="mt-0.5 flex items-center justify-center gap-1">
                                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${sportBadgeClass(court.sport.code)}`}>
                                    {court.sport.name}
                                  </span>
                                  <span className="text-[11px] text-success-800">{avail} trống</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {HOURS.map((hour) => (
                          <div
                            key={hour}
                            className="grid border-b border-neutral-border last:border-b-0"
                            style={{
                              gridTemplateColumns: `68px repeat(${activeCourts.length}, minmax(135px, 1fr))`,
                            }}
                          >
                            <div className="flex items-center justify-center bg-neutral-50 py-2 text-caption font-medium text-neutral-600">
                              {String(hour).padStart(2, "0")}:00
                            </div>
                            {activeCourts.map((court) => {
                              const cellSlots = daySlots.filter(
                                (s) => s.courtId === court.id && vietnamHour(s.startsAt) === hour,
                              );
                              return (
                                <div
                                  key={`${court.id}-${hour}`}
                                  onClick={() => setSelectedCourtId(court.id)}
                                   className="flex min-h-[44px] cursor-pointer flex-col gap-1 border-l border-neutral-border p-1 hover:bg-neutral-50"
                                 >
                                  {isHourClosed(court, hour) && cellSlots.length === 0 &&
                                    <span className="rounded bg-neutral-100 px-2 py-1 text-caption text-neutral-500">Đóng cửa · Đã khóa</span>}
                                  {cellSlots.map((slot) => {
                                    const tone =
                                      slot.availability === "BOOKED"
                                        ? "bg-brand-100 text-brand-800"
                                        : slot.availability === "LOCKED"
                                          ? "bg-warning-100 text-warning-800"
                                          : "bg-success-100 text-success-800";
                                    return (
                                      <div
                                        key={slot.id}
                                        title={`${court.name} · ${formatVietnamTimeRange(slot.startsAt, slot.endsAt)} · ${formatVnd(slot.price)}${slot.lockReason ? ` · ${slot.lockReason}` : ""}`}
                                        className={`rounded px-2 py-1 text-[11px] leading-tight ${tone}`}
                                      >
                                        <div className="font-semibold">
                                          {slotStatusLabel(slot)} · {formatShortPrice(slot.price)}
                                        </div>
                                        <div className="text-[10px] opacity-80">
                                          {formatVietnamTimeRange(slot.startsAt, slot.endsAt)}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 text-caption text-neutral-600">
                        Mẹo: Bấm vào tên sân hoặc ô khung giờ bất kỳ để mở chế độ chỉnh sửa giá / xóa slot của sân đó.
                      </p>
                    </div>
                  ) : (
                    <div className="flex w-full flex-col gap-2">
                      <div className="flex items-center justify-between text-caption text-neutral-600">
                        <span>
                          Sân: <strong>{activeCourts[0]?.name ?? "—"}</strong>{" "}
                          {activeCourts[0] ? `(${activeCourts[0].sport.name} · ${activeCourts[0].status})` : ""}
                        </span>
                        <span>
                          {daySlots.filter((s) => s.availability === "AVAILABLE").length} trống /{" "}
                          {daySlots.length} khung đã mở
                        </span>
                      </div>
                      <div className="flex flex-col divide-y divide-neutral-border rounded-lg border border-neutral-border">
                        {HOURS.map((hour) => {
                          const hourSlots = daySlots.filter((s) => vietnamHour(s.startsAt) === hour);
                          return (
                            <div key={hour} className="grid grid-cols-[72px_minmax(0,1fr)] items-stretch">
                              <div className="flex items-center justify-center bg-neutral-50 px-2 py-3 text-caption-bold text-neutral-600">
                                {String(hour).padStart(2, "0")}:00
                              </div>
                              <div className="flex min-h-[52px] flex-wrap items-center gap-2 p-2">
                                {hourSlots.length === 0 ? (
                                  <span className="text-caption text-neutral-400">{isHourClosed(activeCourts[0], hour) ? "Đóng cửa · Đã khóa" : "Chưa mở khung giờ"}</span>
                                ) : (
                                  hourSlots.map((slot) => {
                                    const isBooked = slot.availability === "BOOKED";
                                    const isLocked = slot.availability === "LOCKED";
                                    const isEditing = editingSlotKey === slot.id;
                                    return (
                                      <div
                                        key={slot.id}
                                        className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 ${
                                          isBooked
                                            ? "border-brand-200 bg-brand-50 text-brand-700"
                                            : isLocked
                                              ? "border-warning-200 bg-warning-50 text-warning-800"
                                              : "border-success-200 bg-success-50 text-success-800"
                                        }`}
                                      >
                                        <div>
                                          <span className="text-body-bold">
                                            {formatVietnamTimeRange(slot.startsAt, slot.endsAt)}
                                          </span>{" "}
                                          · {slotStatusLabel(slot)} · {formatVnd(slot.price)}
                                        </div>
                                        {isLocked && !slot.outsideOpeningHours && (
                                          <Button
                                            variant="secondary"
                                            disabled={busy}
                                            onClick={() => handleToggleSlotLock(slot)}
                                          >
                                            Mở khóa
                                          </Button>
                                        )}
                                        {!isBooked && !isLocked && (
                                          <div className="flex items-center gap-2">
                                            {isEditing ? (
                                              <>
                                                <input
                                                  type="number"
                                                  min={1000}
                                                  step={1000}
                                                  className="w-24 rounded border border-neutral-300 bg-white px-2 py-1 text-caption text-default-font"
                                                  value={editingPrice}
                                                  onChange={(e) => setEditingPrice(e.target.value)}
                                                />
                                                <Button disabled={busy} onClick={() => handleSaveSlotPrice(slot)}>
                                                  Lưu
                                                </Button>
                                                <Button variant="secondary" onClick={() => setEditingSlotKey(null)}>
                                                  Hủy
                                                </Button>
                                              </>
                                            ) : (
                                              <>
                                                <Button
                                                  variant="secondary"
                                                  disabled={busy}
                                                  onClick={() => {
                                                    setEditingSlotKey(slot.id);
                                                    setEditingPrice(String(Number(slot.price)));
                                                  }}
                                                >
                                                  Sửa giá
                                                </Button>
                                                <Button
                                                  variant="secondary"
                                                  disabled={busy}
                                                  onClick={() => handleToggleSlotLock(slot)}
                                                >
                                                  Khóa
                                                </Button>
                                                <Button
                                                  variant="secondary"
                                                  disabled={busy}
                                                  onClick={() => handleRemoveSlot(slot)}
                                                >
                                                  Xóa
                                                </Button>
                                              </>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )
                )}

                {/* WEEK VIEW */}
                {view === "week" && (
                  <div className="w-full overflow-x-auto">
                    <div className="min-w-[680px] rounded-lg border border-neutral-border">
                      <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-neutral-border bg-neutral-50">
                        <div className="p-2 text-center text-caption-bold text-neutral-500">Giờ</div>
                        {weekDates.map((dStr, idx) => {
                          const isToday = dStr === today;
                          const countAvail = (slotsByDate.get(dStr) ?? []).filter(
                            (s) => s.availability === "AVAILABLE",
                          ).length;
                          return (
                            <button
                              key={dStr}
                              type="button"
                              onClick={() => {
                                setAnchorDate(dStr);
                                setView("day");
                              }}
                              className={`cursor-pointer border-l border-neutral-border p-2 text-center transition hover:bg-brand-50 ${
                                isToday ? "bg-brand-50/70" : ""
                              }`}
                            >
                              <div className="text-caption-bold text-default-font">
                                {WEEKDAY_HEADERS[idx]} · {formatDayShort(dStr)}
                              </div>
                              <div className="text-[11px] text-success-800">{countAvail} trống</div>
                            </button>
                          );
                        })}
                      </div>

                      {HOURS.map((hour) => (
                        <div
                          key={hour}
                          className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-neutral-border last:border-b-0"
                        >
                          <div className="flex items-center justify-center bg-neutral-50 py-2 text-caption font-medium text-neutral-600">
                            {String(hour).padStart(2, "0")}:00
                          </div>
                          {weekDates.map((dStr) => {
                            const cellSlots = (slotsByDate.get(dStr) ?? []).filter(
                              (s) => vietnamHour(s.startsAt) === hour,
                            );
                            const availCourts = new Set(
                              cellSlots.filter((s) => s.availability === "AVAILABLE").map((s) => s.courtId),
                            ).size;
                            const locked = cellSlots.filter((s) => s.availability === "LOCKED").length;
                            const booked = cellSlots.filter((s) => s.availability === "BOOKED").length;
                            return (
                              <div
                                key={`${dStr}-${hour}`}
                                onClick={() => {
                                  setAnchorDate(dStr);
                                  setView("day");
                                }}
                                className="flex min-h-[42px] cursor-pointer flex-col gap-1 border-l border-neutral-border p-1 hover:bg-neutral-50"
                              >
                                {activeCourts.length > 0 && activeCourts.every((court) => isHourClosed(court, hour)) && cellSlots.length === 0 &&
                                  <span className="rounded bg-neutral-100 px-1.5 py-1 text-[11px] text-neutral-500">Đóng cửa · Đã khóa</span>}
                                {activeCourts.length > 1 ? (
                                  cellSlots.length > 0 && (
                                    <div className="flex flex-col gap-0.5">
                                      {availCourts > 0 && (
                                        <span className="rounded bg-success-100 px-1.5 py-0.5 text-[10px] font-semibold text-success-800">
                                          {availCourts} sân trống
                                        </span>
                                      )}
                                      {booked > 0 && (
                                        <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800">
                                          {booked} khung đặt
                                        </span>
                                      )}
                                      {locked > 0 && (
                                        <span className="rounded bg-warning-100 px-1.5 py-0.5 text-[10px] font-semibold text-warning-800">
                                          {locked} khung khóa
                                        </span>
                                      )}
                                    </div>
                                  )
                                ) : (
                                  cellSlots.map((slot) => {
                                    const isBooked = slot.availability === "BOOKED";
                                    return (
                                      <div
                                        key={slot.id}
                                        className={`rounded px-1.5 py-1 text-[11px] leading-tight ${
                                          isBooked
                                            ? "bg-brand-100 text-brand-800"
                                            : slot.availability === "LOCKED" ? "bg-warning-100 text-warning-800" : "bg-success-100 text-success-800"
                                        }`}
                                      >
                                        <div className="font-semibold">
                                          {slotStatusLabel(slot)}
                                        </div>
                                        <div>{formatShortPrice(slot.price)}</div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* MONTH VIEW */}
                {view === "month" && (
                  <div className="w-full">
                    <div className="grid grid-cols-7 border-b border-l border-t border-neutral-border bg-neutral-50">
                      {WEEKDAY_HEADERS.map((label) => (
                        <div
                          key={label}
                          className="border-r border-neutral-border py-2 text-center text-caption-bold text-neutral-700"
                        >
                          {label}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 border-l border-neutral-border">
                      {monthCells.map(({ dateStr, inMonth }) => {
                        const list = slotsByDate.get(dateStr) ?? [];
                        const availCount = list.filter((s) => s.availability === "AVAILABLE").length;
                        const lockedCount = list.filter((s) => s.availability === "LOCKED").length;
                        const bookedCount = list.filter((s) => s.availability === "BOOKED").length;
                        const isToday = dateStr === today;
                        const isSelected = dateStr === anchorDate;
                        return (
                          <button
                            key={dateStr}
                            type="button"
                            onClick={() => {
                              setAnchorDate(dateStr);
                              setView("day");
                            }}
                            className={`flex min-h-[96px] cursor-pointer flex-col items-start gap-1 border-b border-r border-neutral-border p-2 text-left transition hover:bg-brand-50/40 ${
                              !inMonth ? "bg-neutral-50 text-neutral-400" : "bg-white text-default-font"
                            } ${isSelected ? "ring-2 ring-inset ring-[#1f5eff]" : ""}`}
                          >
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-caption-bold ${
                                isToday ? "bg-[#1f5eff] text-white" : ""
                              }`}
                            >
                              {Number(dateStr.slice(8, 10))}
                            </span>

                            {list.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {availCount > 0 && (
                                  <span className="rounded bg-success-100 px-1.5 py-0.5 text-[11px] font-medium text-success-800">
                                    {availCount} trống
                                  </span>
                                )}
                                {bookedCount > 0 && (
                                  <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[11px] font-medium text-brand-800">
                                    {bookedCount} đặt
                                  </span>
                                )}
                                {lockedCount > 0 && (
                                  <span className="rounded bg-warning-100 px-1.5 py-0.5 text-[11px] font-medium text-warning-800">
                                    {lockedCount} khóa
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="flex w-full flex-col gap-0.5">
                              {list.slice(0, 2).map((s) => (
                                <span
                                  key={s.id}
                                  className="truncate text-[10px] text-neutral-600"
                                >
                                  {activeCourts.length > 1 ? `${s.courtName} · ` : ""}
                                  {formatVietnamTimeRange(s.startsAt, s.endsAt)}
                                </span>
                              ))}
                              {list.length > 2 && (
                                <span className="text-[10px] text-[#1f5eff]">
                                  +{list.length - 2} khung nữa
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* Right Sidebar: Auto-schedule summary + Maintenance toggle */}
              <aside className="flex min-w-0 flex-col gap-5">
                <div className="flex flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-white p-5">
                  <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                    Lịch mở tự động 30 phút
                  </h2>
                  <p className="text-body text-neutral-600">
                    Mọi sân đang hoạt động được tự động sinh khung giờ <strong>30 phút</strong> từ{" "}
                    <strong>giờ mở cửa đến giờ đóng cửa của cụm sân</strong> cho <strong>30 ngày liên tiếp</strong>.
                  </p>
                  {venues.map((venue) => <p key={venue.id} className="text-caption text-neutral-600">
                    {venue.name}: {venue.openTime}–{venue.closeTime} (giờ Việt Nam)
                  </p>)}
                  <Button variant="secondary" onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>Sửa giờ hoạt động cụm sân</Button>
                  <p className="text-caption text-neutral-600">
                    Bạn chỉ cần chỉnh giá thuê theo khung giờ hoặc bấm khóa/mở khóa những giờ cần bảo trì.
                  </p>
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => navigate("/doi-tac/san-bang-gia")}
                  >
                    Chỉnh bảng giá hàng loạt
                  </Button>
                </div>

                {singleCourt && (
                  <div className="flex flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-white p-5">
                    <h3 className="text-heading-3 font-heading-3 text-default-font">
                      Trạng thái sân
                    </h3>
                    <p className="text-caption text-neutral-600">
                      {singleCourt.name}: <strong>{singleCourt.status}</strong>
                    </p>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => handleToggleCourtMaintenance(singleCourt)}
                    >
                      {singleCourt.status === "MAINTENANCE"
                        ? "Mở lại sân hoạt động"
                        : "Chuyển sân sang bảo trì"}
                    </Button>
                  </div>
                )}
              </aside>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default PartnerAvailabilityMaintenance;
