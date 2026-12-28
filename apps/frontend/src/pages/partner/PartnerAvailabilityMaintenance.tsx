"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  autoGenerateWeekSlots,
  formatVnd,
  formatVietnamTimeRange,
  getCourtSchedule,
  getOwnerCourts,
  lockCourtSlot,
  removeCourtSlot,
  saveCourtSchedule,
  todayVietnamDate,
  updateCourt,
  updateCourtSlot,
  unlockCourtSlot,
  vietnamDatePart,
  type CourtSchedule,
  type OwnerCourt,
  type OwnerCourtSlot,
} from "@/lib/courts-api";

type CalendarView = "day" | "week" | "month";

const LOCK_REASON = "Chủ sân khóa khung giờ";

function slotStatusLabel(slot: OwnerCourtSlot): string {
  if (slot.availability === "BOOKED") return "Đã đặt";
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

const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00 -> 22:00
const WEEKDAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const SCHEDULE_WEEKDAYS = [
  { dayOfWeek: 1, label: "Thứ 2" },
  { dayOfWeek: 2, label: "Thứ 3" },
  { dayOfWeek: 3, label: "Thứ 4" },
  { dayOfWeek: 4, label: "Thứ 5" },
  { dayOfWeek: 5, label: "Thứ 6" },
  { dayOfWeek: 6, label: "Thứ 7" },
  { dayOfWeek: 0, label: "Chủ nhật" },
];

interface ScheduleDayDraft {
  dayOfWeek: number;
  selected: boolean;
  openTime: string;
  closeTime: string;
  durationMinutes: string;
  price: string;
}

function emptyScheduleDays(): ScheduleDayDraft[] {
  return SCHEDULE_WEEKDAYS.map(({ dayOfWeek }) => ({
    dayOfWeek,
    selected: false,
    openTime: "06:00",
    closeTime: "22:00",
    durationMinutes: "60",
    price: "",
  }));
}

function scheduleDaysFromSaved(saved: CourtSchedule | null): ScheduleDayDraft[] {
  return SCHEDULE_WEEKDAYS.map(({ dayOfWeek }) => {
    const found = saved?.days.find((day) => day.dayOfWeek === dayOfWeek);
    if (!found) {
      return {
        dayOfWeek,
        selected: false,
        openTime: "06:00",
        closeTime: "22:00",
        durationMinutes: "60",
        price: "",
      };
    }
    return {
      dayOfWeek,
      selected: true,
      openTime: found.openTime,
      closeTime: found.closeTime,
      durationMinutes: String(found.durationMinutes),
      price: String(found.price),
    };
  });
}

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
  const loading = loadedKey !== reloadKey;

  // Per-court automatic schedule draft (applies to the selected single court)
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleDays, setScheduleDays] = useState<ScheduleDayDraft[]>(emptyScheduleDays);
  const [closedDates, setClosedDates] = useState<string[]>([]);
  const [closedDateInput, setClosedDateInput] = useState("");
  const [loadedScheduleKey, setLoadedScheduleKey] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [manualStartDate, setManualStartDate] = useState(today);
  const [manualDays, setManualDays] = useState<number>(7);

  const [editingSlotKey, setEditingSlotKey] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getOwnerCourts(controller.signal)
      .then((list) => {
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
    return () => controller.abort();
  }, [reloadKey]);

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
  const singleCourtId = singleCourt?.id ?? null;
  const scheduleRequestKey = singleCourtId ? `${singleCourtId}|${reloadKey}` : "";
  const scheduleLoading = Boolean(singleCourtId) && loadedScheduleKey !== scheduleRequestKey;

  useEffect(() => {
    if (!singleCourtId) return;
    const controller = new AbortController();
    getCourtSchedule(singleCourtId, controller.signal)
      .then((saved) => {
        if (controller.signal.aborted) return;
        setScheduleEnabled(Boolean(saved?.enabled));
        setScheduleDays(scheduleDaysFromSaved(saved));
        setClosedDates(saved?.closedDates ?? []);
        setScheduleError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setScheduleError(cause instanceof Error ? cause.message : "Không thể tải mẫu lịch.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedScheduleKey(scheduleRequestKey);
      });
    return () => controller.abort();
  }, [singleCourtId, scheduleRequestKey]);

  // Flatten and index all slots across activeCourts by YYYY-MM-DD
  const slotsByDate = new Map<string, EnrichedSlot[]>();
  for (const court of activeCourts) {
    for (const slot of court.slots) {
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

  function updateScheduleDay(dayOfWeek: number, patch: Partial<ScheduleDayDraft>) {
    setScheduleDays((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d)),
    );
  }

  function handleAddClosedDate() {
    if (!closedDateInput) return;
    if (!closedDates.includes(closedDateInput)) {
      setClosedDates((prev) => [...prev, closedDateInput].sort());
    }
    setClosedDateInput("");
  }

  function handleRemoveClosedDate(date: string) {
    setClosedDates((prev) => prev.filter((d) => d !== date));
  }

  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!singleCourt) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const enabledDays = scheduleDays
        .filter((d) => d.selected)
        .map((d) => ({
          dayOfWeek: d.dayOfWeek,
          openTime: d.openTime,
          closeTime: d.closeTime,
          durationMinutes: Number(d.durationMinutes),
          price: Number(d.price),
        }));
      if (scheduleEnabled && enabledDays.length === 0) {
        setError("Hãy chọn ít nhất một ngày trong tuần để bật mẫu lịch tự động.");
        return;
      }
      for (const day of enabledDays) {
        const label = SCHEDULE_WEEKDAYS.find((w) => w.dayOfWeek === day.dayOfWeek)?.label ?? "";
        if (day.closeTime <= day.openTime) {
          setError(`${label}: giờ đóng cửa phải sau giờ mở cửa.`);
          return;
        }
        if (!Number.isInteger(day.durationMinutes) || day.durationMinutes < 15 || day.durationMinutes > 240) {
          setError(`${label}: thời lượng mỗi khung phải từ 15 đến 240 phút.`);
          return;
        }
        if (!Number.isInteger(day.price) || day.price <= 0) {
          setError(`${label}: giá khung giờ phải là số nguyên dương.`);
          return;
        }
      }
      await saveCourtSchedule(singleCourt.id, {
        enabled: scheduleEnabled,
        days: enabledDays,
        closedDates,
      });
      setNotice(`Đã lưu mẫu lịch tự động cho ${singleCourt.name}.`);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể lưu mẫu lịch tự động.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAutoGenerateWeek(e: React.FormEvent) {
    e.preventDefault();
    if (activeCourts.length === 0) return;
    setError("");
    setNotice("");

    setBusy(true);
    try {
      const settled = await Promise.allSettled(
        activeCourts.map((court) =>
          autoGenerateWeekSlots(court.id, {
            startDate: manualStartDate,
            days: manualDays,
          }),
        ),
      );
      const results: Array<{ createdCount: number; skippedCount: number; startDate: string; endDate: string }> = [];
      const failed: Array<{ courtName: string; reason: string }> = [];
      settled.forEach((outcome, index) => {
        if (outcome.status === "fulfilled") {
          results.push(outcome.value);
          return;
        }
        const raw = outcome.reason instanceof Error ? outcome.reason.message : "";
        let reason = raw || "Không thể mở lịch tự động.";
        if (/enabled court schedule/i.test(raw) || /mẫu lịch tự động/i.test(raw)) {
          reason = "chưa bật mẫu lịch tự động (hãy chọn sân này để cấu hình mẫu lịch)";
        } else if (/must be active/i.test(raw)) {
          reason = "sân hoặc cụm sân đang tạm ngưng / bảo trì";
        }
        failed.push({ courtName: activeCourts[index]!.name, reason });
      });
      if (results.length > 0) {
        const totalCreated = results.reduce((sum, r) => sum + r.createdCount, 0);
        const totalSkipped = results.reduce((sum, r) => sum + r.skippedCount, 0);
        const first = results[0]!;
        setNotice(
          `Đã tự động mở ${totalCreated} khung giờ cho ${results.length} sân từ ${first.startDate} đến ${first.endDate}${
            totalSkipped > 0 ? ` (bỏ qua ${totalSkipped} khung đã có sẵn)` : ""
          }.`,
        );
        setReloadKey((k) => k + 1);
      }
      if (failed.length > 0) {
        setError(
          `Không mở được lịch cho: ${failed.map((f) => `${f.courtName} (${f.reason})`).join("; ")}.`,
        );
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể tự động tạo lịch tuần.");
    } finally {
      setBusy(false);
    }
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
      <div className="flex w-full items-center justify-end gap-3 bg-white px-8 py-3 mobile:flex-wrap mobile:justify-start mobile:px-4">
        <Button variant="secondary" onClick={() => navigate("/doi-tac/tong-quan")}>
          Tổng quan
        </Button>
        <Button variant="secondary" onClick={() => navigate("/doi-tac/san-bang-gia")}>
          Sân &amp; bảng giá
        </Button>
      </div>

      <main className="mx-auto flex w-full max-w-[1400px] flex-col items-start gap-5 px-6 py-6 mobile:px-4">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-heading-2 font-heading-2 text-default-font">
                Lịch đa sân &amp; khung giờ trống
              </h1>
              <span className="rounded-full border border-success-300 bg-success-50 px-3 py-1 text-caption-bold text-success-800">
                Tự động duy trì 7 ngày tới
              </span>
            </div>
            <p className="text-body font-body text-neutral-600">
              Hệ thống tự động mở lịch cuốn chiếu 7 ngày cho các sân đang hoạt động và đã bật mẫu lịch tự động — không cần tạo thủ công hằng ngày.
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
                                  <span className="text-caption text-neutral-400">Chưa mở khung giờ</span>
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
                                        {isLocked && (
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
                            const avail = cellSlots.filter((s) => s.availability === "AVAILABLE").length;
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
                                {activeCourts.length > 1 ? (
                                  cellSlots.length > 0 && (
                                    <div className="flex flex-col gap-0.5">
                                      {avail > 0 && (
                                        <span className="rounded bg-success-100 px-1.5 py-0.5 text-[10px] font-semibold text-success-800">
                                          {avail} sân trống
                                        </span>
                                      )}
                                      {booked > 0 && (
                                        <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800">
                                          {booked} đã đặt
                                        </span>
                                      )}
                                      {locked > 0 && (
                                        <span className="rounded bg-warning-100 px-1.5 py-0.5 text-[10px] font-semibold text-warning-800">
                                          {locked} đã khóa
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
                                            : "bg-success-100 text-success-800"
                                        }`}
                                      >
                                        <div className="font-semibold">
                                          {isBooked ? "Đã đặt" : "Trống"}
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

              {/* Right Sidebar: Bulk/Single Auto-generate 7 days + Maintenance toggle */}
              <aside className="flex min-w-0 flex-col gap-5">
                <form
                  onSubmit={handleAutoGenerateWeek}
                  className="flex flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-white p-5"
                >
                  <div>
                    <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                      Tự động mở lịch tuần (1–7 ngày)
                    </h2>
                    <p className="mt-1 text-caption text-neutral-600">
                      Áp dụng cho:{" "}
                      <strong>
                        {singleCourt
                          ? `${singleCourt.name} (${singleCourt.sport.name})`
                          : `Tất cả ${activeCourts.length} sân đang lọc`}
                      </strong>
                    </p>
                  </div>

                  <div className="grid w-full grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-caption-bold text-default-font">Từ ngày</span>
                      <input
                        type="date"
                        className="rounded-md border border-neutral-300 px-2.5 py-2 text-body"
                        value={manualStartDate}
                        onChange={(e) => setManualStartDate(e.target.value)}
                        required
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-caption-bold text-default-font">Số ngày</span>
                      <select
                        className="rounded-md border border-neutral-300 bg-white px-2.5 py-2 text-body"
                        value={manualDays}
                        onChange={(e) => setManualDays(Number(e.target.value))}
                      >
                        <option value={7}>7 ngày (1 tuần)</option>
                        <option value={5}>5 ngày</option>
                        <option value={3}>3 ngày</option>
                        <option value={1}>1 ngày</option>
                      </select>
                    </label>
                  </div>

                  <p className="text-caption text-neutral-600">
                    Sinh khung giờ từ mẫu lịch đã lưu của sân (tự bỏ qua ngày nghỉ và các khung giờ đã tồn tại).
                  </p>

                  <Button type="submit" className="w-full" disabled={busy || activeCourts.length === 0}>
                    {busy
                      ? "Đang mở lịch..."
                      : `Mở tự động ${manualDays} ngày (${activeCourts.length} sân)`}
                  </Button>
                </form>

                {singleCourt && (
                  <form
                    onSubmit={handleSaveSchedule}
                    className="flex flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-white p-5"
                  >
                    <h3 className="text-heading-3 font-heading-3 text-default-font">
                      Mẫu lịch tự động ({singleCourt.name})
                    </h3>
                    {scheduleLoading ? (
                      <p className="text-caption text-neutral-600">Đang tải mẫu lịch...</p>
                    ) : (
                      <>
                        {scheduleError && (
                          <p className="text-caption text-error-700">{scheduleError}</p>
                        )}
                        <label className="flex items-center gap-2 text-body text-default-font">
                          <input
                            type="checkbox"
                            checked={scheduleEnabled}
                            onChange={(e) => setScheduleEnabled(e.target.checked)}
                          />
                          <span>Bật tự động sinh lịch hằng ngày</span>
                        </label>

                        <div className="flex w-full flex-col gap-2">
                          <span className="text-caption-bold text-default-font">Ngày mở lịch trong tuần</span>
                          {scheduleDays.map((day) => {
                            const weekday = SCHEDULE_WEEKDAYS.find((w) => w.dayOfWeek === day.dayOfWeek);
                            return (
                              <div
                                key={day.dayOfWeek}
                                className={`flex w-full flex-col gap-2 rounded-lg border p-2 ${
                                  day.selected ? "border-brand-200 bg-brand-50/40" : "border-neutral-border bg-white"
                                }`}
                              >
                                <label className="flex items-center gap-2 text-caption-bold text-default-font">
                                  <input
                                    type="checkbox"
                                    checked={day.selected}
                                    onChange={(e) => updateScheduleDay(day.dayOfWeek, { selected: e.target.checked })}
                                  />
                                  <span>{weekday?.label}</span>
                                </label>
                                {day.selected && (
                                  <div className="grid w-full grid-cols-2 gap-2">
                                    <label className="flex flex-col gap-1">
                                      <span className="text-[11px] text-neutral-600">Mở cửa</span>
                                      <input
                                        type="time"
                                        className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-caption"
                                        value={day.openTime}
                                        onChange={(e) => updateScheduleDay(day.dayOfWeek, { openTime: e.target.value })}
                                      />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                      <span className="text-[11px] text-neutral-600">Đóng cửa</span>
                                      <input
                                        type="time"
                                        className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-caption"
                                        value={day.closeTime}
                                        onChange={(e) => updateScheduleDay(day.dayOfWeek, { closeTime: e.target.value })}
                                      />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                      <span className="text-[11px] text-neutral-600">Phút / khung</span>
                                      <input
                                        type="number"
                                        min={15}
                                        max={240}
                                        step={15}
                                        className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-caption"
                                        value={day.durationMinutes}
                                        onChange={(e) => updateScheduleDay(day.dayOfWeek, { durationMinutes: e.target.value })}
                                      />
                                    </label>
                                    <label className="flex flex-col gap-1">
                                      <span className="text-[11px] text-neutral-600">Giá (đ)</span>
                                      <input
                                        type="number"
                                        min={1000}
                                        step={1000}
                                        className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-caption"
                                        value={day.price}
                                        onChange={(e) => updateScheduleDay(day.dayOfWeek, { price: e.target.value })}
                                      />
                                    </label>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex w-full flex-col gap-2">
                          <span className="text-caption-bold text-default-font">Ngày nghỉ</span>
                          <div className="flex w-full items-center gap-2">
                            <input
                              type="date"
                              aria-label="Thêm ngày nghỉ"
                              className="min-w-0 flex-1 rounded-md border border-neutral-300 px-2 py-1 text-caption"
                              value={closedDateInput}
                              onChange={(e) => setClosedDateInput(e.target.value)}
                            />
                            <Button type="button" variant="secondary" onClick={handleAddClosedDate}>
                              Thêm
                            </Button>
                          </div>
                          {closedDates.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {closedDates.map((date) => (
                                <span
                                  key={date}
                                  className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-700"
                                >
                                  {date}
                                  <button
                                    type="button"
                                    aria-label={`Xóa ngày nghỉ ${date}`}
                                    className="text-error-700"
                                    onClick={() => handleRemoveClosedDate(date)}
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <Button type="submit" variant="secondary" disabled={busy}>
                          {busy ? "Đang lưu..." : "Lưu mẫu lịch tự động"}
                        </Button>
                      </>
                    )}
                  </form>
                )}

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
