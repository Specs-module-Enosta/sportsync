"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  batchUpdateCourtPricing,
  deleteCourt,
  formatVnd,
  getActiveSports,
  getOwnerCourts,
  todayVietnamDate,
  updateCourt,
  type ActiveSport,
  type OwnerCourt,
} from "@/lib/courts-api";

type CourtStatus = "ACTIVE" | "MAINTENANCE" | "INACTIVE";
type StatusFilter = "ALL" | CourtStatus;

const SPORT_MATCH_FORMATS: Record<string, string[]> = {
  BADMINTON: ["1v1", "2v2"],
  PICKLEBALL: ["1v1", "2v2"],
  FOOTBALL: ["5v5", "7v7", "11v11"],
};

function normalizeCourtStatus(status: string): CourtStatus {
  if (status === "MAINTENANCE" || status === "INACTIVE") return status;
  return "ACTIVE";
}

function courtStatusLabel(status: string): string {
  if (status === "ACTIVE") return "Hoạt động";
  if (status === "MAINTENANCE") return "Bảo trì";
  return "Tạm ngưng";
}

function courtStatusBadgeClass(status: string): string {
  if (status === "ACTIVE") return "bg-success-50 text-success-800 border-success-200";
  if (status === "MAINTENANCE") return "bg-warning-50 text-warning-800 border-warning-200";
  return "bg-neutral-100 text-neutral-700 border-neutral-200";
}

function courtMinPrice(court: OwnerCourt): number | null {
  if (court.slots.length === 0) return null;
  let min = Number.POSITIVE_INFINITY;
  for (const slot of court.slots) {
    const val = Number(slot.price);
    if (Number.isFinite(val) && val < min) min = val;
  }
  return Number.isFinite(min) ? min : null;
}

function PartnerCourtsPricing() {
  const navigate = useNavigate();
  const [courts, setCourts] = useState<OwnerCourt[]>([]);
  const [sports, setSports] = useState<ActiveSport[]>([]);

  // Scalable multi-court filters
  const [searchQuery, setSearchQuery] = useState("");
  const [venueFilter, setVenueFilter] = useState<string>("ALL");
  const [sportFilter, setSportFilter] = useState<number | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [selectedCourtId, setSelectedCourtId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const loading = loadedKey !== reloadKey;

  const [courtName, setCourtName] = useState("");
  const [courtSportId, setCourtSportId] = useState<number>(0);
  const [courtMatchFormats, setCourtMatchFormats] = useState<string[]>([]);
  const [surfaceType, setSurfaceType] = useState("");
  const [courtStatus, setCourtStatus] = useState<CourtStatus>("ACTIVE");

  // Batch pricing update for unbooked slots
  const [newPrice, setNewPrice] = useState("120000");
  const [fromDate, setFromDate] = useState(todayVietnamDate());
  const [toDate, setToDate] = useState("");
  const [startHour, setStartHour] = useState("17");
  const [endHour, setEndHour] = useState("22");

  const [savingCourt, setSavingCourt] = useState(false);
  const [confirmDeleteCourt, setConfirmDeleteCourt] = useState(false);
  const [deletingCourt, setDeletingCourt] = useState(false);
  const [savingPricing, setSavingPricing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function syncForm(court: OwnerCourt) {
    setSelectedCourtId(court.id);
    setCourtName(court.name);
    setCourtSportId(court.sport.id);
    setCourtMatchFormats(court.matchFormats ?? []);
    setSurfaceType(court.surfaceType ?? "");
    setCourtStatus(normalizeCourtStatus(court.status));
    setConfirmDeleteCourt(false);
  }

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getOwnerCourts(controller.signal, { from: todayVietnamDate() }), getActiveSports(controller.signal)])
      .then(([courtList, sportList]) => {
        setCourts(courtList);
        setSports(sportList);
        setError("");
        const next = courtList.find((c) => c.id === selectedCourtId) ?? courtList[0] ?? null;
        if (next) syncForm(next);
        else setSelectedCourtId("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Không thể tải danh sách sân.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(reloadKey);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  const venueOptions = Array.from(
    courts.reduce((map, court) => {
      const existing = map.get(court.venue.id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(court.venue.id, {
          id: court.venue.id,
          name: court.venue.name,
          areaName: court.venue.areaName,
          count: 1,
        });
      }
      return map;
    }, new Map<string, { id: string; name: string; areaName: string; count: number }>()).values(),
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleCourts = courts.filter((court) => {
    if (venueFilter !== "ALL" && court.venue.id !== venueFilter) return false;
    if (sportFilter !== "ALL" && court.sport.id !== sportFilter) return false;
    if (statusFilter !== "ALL" && normalizeCourtStatus(court.status) !== statusFilter) return false;
    if (normalizedQuery) {
      const haystack = `${court.name} ${court.venue.name} ${court.venue.areaName} ${court.sport.name} ${court.surfaceType ?? ""}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });

  // Group visible courts by venue so owners with 20-50+ courts can scan effortlessly
  const groupedCourts = Array.from(
    visibleCourts.reduce((map, court) => {
      const group = map.get(court.venue.id) ?? {
        venueId: court.venue.id,
        venueName: court.venue.name,
        areaName: court.venue.areaName,
        items: [],
      };
      group.items.push(court);
      map.set(court.venue.id, group);
      return map;
    }, new Map<string, { venueId: string; venueName: string; areaName: string; items: OwnerCourt[] }>()).values(),
  );

  const selectedCourt =
    courts.find((c) => c.id === selectedCourtId) ?? visibleCourts[0] ?? null;

  const activeCount = courts.filter((c) => normalizeCourtStatus(c.status) === "ACTIVE").length;
  const maintenanceCount = courts.filter((c) => normalizeCourtStatus(c.status) === "MAINTENANCE").length;
  const inactiveCount = courts.filter((c) => normalizeCourtStatus(c.status) === "INACTIVE").length;
  const hasActiveFilters =
    Boolean(normalizedQuery) || venueFilter !== "ALL" || sportFilter !== "ALL" || statusFilter !== "ALL";

  function resetFilters() {
    setSearchQuery("");
    setVenueFilter("ALL");
    setSportFilter("ALL");
    setStatusFilter("ALL");
  }

  const editedSport = sports.find((s) => s.id === courtSportId);
  const availableMatchFormats = editedSport ? SPORT_MATCH_FORMATS[editedSport.code] ?? [] : [];

  async function handleSaveCourt(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourt) return;
    setError("");
    setNotice("");
    const validFormats = courtMatchFormats.filter((fmt) => availableMatchFormats.includes(fmt));
    if (availableMatchFormats.length > 0 && validFormats.length === 0) {
      setError("Vui lòng chọn ít nhất một loại đấu cho môn thể thao của sân.");
      return;
    }
    setSavingCourt(true);
    try {
      await updateCourt(selectedCourt.id, {
        name: courtName.trim(),
        sportId: courtSportId,
        surfaceType: surfaceType.trim() || null,
        ...(availableMatchFormats.length > 0 ? { matchFormats: validFormats } : {}),
        status: courtStatus,
      });
      setNotice(`Đã cập nhật sân "${courtName.trim()}" vào cơ sở dữ liệu.`);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật thông tin sân.");
    } finally {
      setSavingCourt(false);
    }
  }

  async function handleDeleteCourt() {
    if (!selectedCourt || deletingCourt) return;
    setError("");
    setNotice("");
    setDeletingCourt(true);
    try {
      const deleted = await deleteCourt(selectedCourt.id);
      setConfirmDeleteCourt(false);
      setSelectedCourtId("");
      setNotice(`Đã xóa sân con "${deleted.name}" khỏi hệ thống.`);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể xóa sân con.");
    } finally {
      setDeletingCourt(false);
    }
  }

  async function handleBatchPricing(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourt) return;
    setError("");
    setNotice("");
    const priceNum = Number(newPrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError("Giá thuê phải là số dương hợp lệ.");
      return;
    }
    setSavingPricing(true);
    try {
      const res = await batchUpdateCourtPricing(selectedCourt.id, {
        price: priceNum,
        ...(fromDate ? { fromDate } : {}),
        ...(toDate ? { toDate } : {}),
        ...(startHour !== "" ? { startHour: Number(startHour) } : {}),
        ...(endHour !== "" ? { endHour: Number(endHour) } : {}),
      });
      setNotice(
        res.updatedCount > 0
          ? `Đã cập nhật giá ${formatVnd(priceNum)} cho ${res.updatedCount} khung giờ trống (không đổi giá lượt đã đặt).`
          : "Không có khung giờ trống nào trong khoảng lọc để cập nhật giá.",
      );
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật bảng giá.");
    } finally {
      setSavingPricing(false);
    }
  }

  // Group current distinct slot prices for selected court
  const priceSummary = selectedCourt
    ? Array.from(
        selectedCourt.slots.reduce((map, slot) => {
          const key = Number(slot.price);
          const item = map.get(key) ?? { price: key, total: 0, available: 0 };
          item.total += 1;
          if (slot.availability === "AVAILABLE") item.available += 1;
          map.set(key, item);
          return map;
        }, new Map<number, { price: number; total: number; available: number }>()).values(),
      ).sort((a, b) => a.price - b.price)
    : [];

  return (
    <div className="flex h-full min-h-screen w-full flex-col items-start bg-[#f2f7fd]">
      <AppHeader mode="partner" />
      <div className="flex w-full items-center justify-end gap-3 bg-white px-8 py-3 mobile:flex-wrap mobile:justify-start mobile:px-4">
        <Button variant="secondary" onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>
          Thông tin cụm sân
        </Button>
        <Button variant="secondary" onClick={() => navigate("/doi-tac/them-san")}>
          + Thêm sân con
        </Button>
        <Button onClick={() => navigate("/doi-tac/lich-trong-bao-tri")}>
          Lịch trống &amp; bảo trì
        </Button>
      </div>

      <main className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-5 px-8 py-7 mobile:px-4 mobile:py-5">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-heading-2 font-heading-2 text-default-font">
              Sân con, môn thể thao &amp; giá thuê sân
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => navigate("/doi-tac/them-san")}>+ Thêm sân con</Button>
            <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              Làm mới
            </Button>
          </div>
        </div>

        {notice && (
          <div className="w-full rounded-lg border border-success-300 bg-success-50 px-4 py-3 text-body-bold text-success-800">
            {notice}
          </div>
        )}

        {error && (
          <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-body-bold text-error-800">
            <span>{error}</span>
            <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              Thử lại
            </Button>
          </div>
        )}

        {loading ? (
          <div className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">
            Đang tải danh sách sân con...
          </div>
        ) : courts.length === 0 ? (
          <div className="flex w-full flex-col items-start gap-3 rounded-lg border border-neutral-border bg-white p-6">
            <p className="text-body text-neutral-700">
              Chưa có sân con nào thuộc tài khoản của bạn để quản lý.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => navigate("/doi-tac/them-san")}>+ Thêm sân con</Button>
              <Button variant="secondary" onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>
                Xem thông tin cụm sân
              </Button>
            </div>
          </div>
        ) : (
          <>
            <section
              aria-label="Thống kê nhanh sân con"
              className="grid w-full grid-cols-4 gap-3 mobile:grid-cols-2"
            >
              <div className="rounded-xl border border-neutral-border bg-white px-4 py-3">
                <p className="text-caption text-neutral-600">Tổng số sân con</p>
                <p className="mt-1 text-heading-3 font-heading-3 text-default-font">{courts.length}</p>
              </div>
              <div className="rounded-xl border border-neutral-border bg-white px-4 py-3">
                <p className="text-caption text-neutral-600">Đang hoạt động</p>
                <p className="mt-1 text-heading-3 font-heading-3 text-success-700">{activeCount}</p>
              </div>
              <div className="rounded-xl border border-neutral-border bg-white px-4 py-3">
                <p className="text-caption text-neutral-600">Đang bảo trì</p>
                <p className="mt-1 text-heading-3 font-heading-3 text-warning-700">{maintenanceCount}</p>
              </div>
              <div className="rounded-xl border border-neutral-border bg-white px-4 py-3">
                <p className="text-caption text-neutral-600">Tạm ngưng</p>
                <p className="mt-1 text-heading-3 font-heading-3 text-neutral-700">{inactiveCount}</p>
              </div>
            </section>

            <section
              aria-label="Bộ lọc và tìm kiếm sân con"
              className="flex w-full flex-col gap-3 rounded-xl border border-neutral-border bg-white p-4"
            >
              <div className="grid w-full grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)] gap-3 mobile:grid-cols-1">
                <label className="flex flex-col gap-1">
                  <span className="text-caption-bold text-neutral-700">Tìm nhanh sân con</span>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Nhập tên sân, cụm sân hoặc mặt sân..."
                    className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-body text-default-font outline-none focus:border-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-caption-bold text-neutral-700">Cụm sân</span>
                  <select
                    value={venueFilter}
                    onChange={(e) => setVenueFilter(e.target.value)}
                    className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-body text-default-font outline-none focus:border-brand-600"
                  >
                    <option value="ALL">Tất cả cụm sân ({venueOptions.length})</option>
                    {venueOptions.map((venue) => (
                      <option key={venue.id} value={venue.id}>
                        {venue.name} ({venue.count} sân)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-caption-bold text-neutral-700">Trạng thái</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                    className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-body text-default-font outline-none focus:border-brand-600"
                  >
                    <option value="ALL">Tất cả trạng thái</option>
                    <option value="ACTIVE">Đang hoạt động</option>
                    <option value="MAINTENANCE">Đang bảo trì</option>
                    <option value="INACTIVE">Tạm ngưng</option>
                  </select>
                </label>
              </div>

              <div className="flex w-full flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo môn thể thao">
                  <button
                    type="button"
                    aria-pressed={sportFilter === "ALL"}
                    onClick={() => setSportFilter("ALL")}
                    className={`rounded-full border px-3.5 py-1.5 text-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                      sportFilter === "ALL"
                        ? "border-[#1f5eff] bg-[#1f5eff] text-white"
                        : "border-neutral-border bg-white text-default-font hover:bg-neutral-50"
                    }`}
                  >
                    Tất cả môn ({courts.length})
                  </button>
                  {sports
                    .filter((s) => courts.some((c) => c.sport.id === s.id))
                    .map((sport) => {
                      const count = courts.filter((c) => c.sport.id === sport.id).length;
                      const active = sportFilter === sport.id;
                      return (
                        <button
                          key={sport.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSportFilter(sport.id)}
                          className={`rounded-full border px-3.5 py-1.5 text-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                            active
                              ? "border-[#1f5eff] bg-[#1f5eff] text-white"
                              : "border-neutral-border bg-white text-default-font hover:bg-neutral-50"
                          }`}
                        >
                          {sport.name} ({count})
                        </button>
                      );
                    })}
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-caption-bold text-brand-700 underline hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-600"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            </section>

            <section className="grid w-full grid-cols-[minmax(290px,360px)_minmax(0,1fr)] items-start gap-5 mobile:grid-cols-1">
              <aside
                aria-label="Danh sách sân con"
                className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-border bg-white"
              >
                <div className="flex items-center justify-between border-b border-neutral-border bg-neutral-50 px-4 py-3">
                  <h2 className="text-body-bold font-body-bold text-default-font">
                    Danh sách sân con
                  </h2>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-caption-bold text-neutral-700 border border-neutral-border">
                    {visibleCourts.length} / {courts.length}
                  </span>
                </div>

                {groupedCourts.length === 0 ? (
                  <div className="flex flex-col items-start gap-3 p-5 text-body text-neutral-600">
                    <p>Không tìm thấy sân con nào khớp bộ lọc hiện tại.</p>
                    <Button variant="secondary" onClick={resetFilters}>
                      Đặt lại bộ lọc
                    </Button>
                  </div>
                ) : (
                  <div className="max-h-[680px] overflow-y-auto divide-y divide-neutral-100 mobile:max-h-[360px]">
                    {groupedCourts.map((group) => (
                      <div key={group.venueId} className="flex flex-col">
                        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-[#f8fafc] px-4 py-2 border-b border-neutral-100">
                          <span className="min-w-0 truncate text-caption-bold text-neutral-700" title={group.venueName}>
                            {group.venueName}
                          </span>
                          <span className="shrink-0 text-caption text-neutral-500">
                            {group.items.length} sân
                          </span>
                        </div>
                        <ul className="flex flex-col gap-1.5 p-2.5">
                          {group.items.map((court) => {
                            const active = selectedCourt?.id === court.id;
                            const availableSlots = court.slots.filter((s) => s.availability === "AVAILABLE").length;
                            const minPrice = courtMinPrice(court);
                            return (
                              <li key={court.id}>
                                <button
                                  type="button"
                                  aria-current={active ? "true" : undefined}
                                  onClick={() => {
                                    syncForm(court);
                                    setNotice("");
                                    setError("");
                                  }}
                                  className={`flex w-full cursor-pointer flex-col gap-1.5 rounded-lg border px-3.5 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                                    active
                                      ? "border-[#1f5eff] bg-[#eff6ff] ring-1 ring-[#1f5eff]"
                                      : "border-transparent bg-white hover:border-neutral-200 hover:bg-neutral-50"
                                  }`}
                                >
                                  <div className="flex w-full items-center justify-between gap-2">
                                    <span className="min-w-0 flex-1 truncate text-body-bold font-body-bold text-default-font">
                                      {court.name}
                                    </span>
                                    <span
                                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${courtStatusBadgeClass(court.status)}`}
                                    >
                                      {courtStatusLabel(court.status)}
                                    </span>
                                  </div>
                                  <div className="flex w-full flex-wrap items-center justify-between gap-2 text-caption text-neutral-600">
                                    <span>{court.sport.name}</span>
                                    <span>
                                      {availableSlots > 0 ? `${availableSlots} slot trống` : "Chưa có slot"}
                                      {minPrice !== null ? ` · từ ${formatVnd(minPrice)}` : ""}
                                    </span>
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </aside>

              {selectedCourt ? (
                <div className="flex min-w-0 flex-col gap-5">
                  {selectedCourt.venue.status !== "ACTIVE" && (
                    <div
                      role="status"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning-300 bg-warning-50 px-5 py-3.5 text-body text-warning-900"
                    >
                      <span>
                        Cụm sân <strong>{selectedCourt.venue.name}</strong> đang ở trạng thái{" "}
                        <strong>
                          {selectedCourt.venue.status === "CLOSED"
                            ? "Đang tạm đóng"
                            : selectedCourt.venue.status === "PENDING_REVIEW"
                              ? "Chờ quản trị viên duyệt"
                              : "Tạm ngưng / Bị từ chối"}
                        </strong>
                        .{" "}
                        {selectedCourt.venue.status === "CLOSED"
                          ? "Người chơi sẽ không thấy sân cho đến khi bạn mở lại ở trang Tổng quan."
                          : "Người chơi chỉ thấy và đặt được sân sau khi cụm sân được duyệt."}
                      </span>
                      <Button variant="secondary" onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>
                        Xem cụm sân
                      </Button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-border bg-white px-6 py-4 mobile:px-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-caption text-neutral-600">
                        {selectedCourt.venue.name} · {selectedCourt.venue.areaName}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <h2 className="break-words text-heading-3 font-heading-3 text-default-font">
                          {selectedCourt.name}
                        </h2>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-caption-bold ${courtStatusBadgeClass(selectedCourt.status)}`}
                        >
                          {courtStatusLabel(selectedCourt.status)}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={() => navigate("/doi-tac/lich-trong-bao-tri")}
                    >
                      Mở lịch trống sân này
                    </Button>
                  </div>

                  <div className="grid w-full grid-cols-2 items-start gap-5 xl:grid-cols-2 max-xl:grid-cols-1">
                    <form
                      onSubmit={handleSaveCourt}
                      className="flex min-w-0 flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4"
                    >
                      <h3 className="w-full text-heading-3 font-heading-3 text-default-font">
                        Thông tin sân con
                      </h3>

                      <label className="flex w-full flex-col gap-1.5">
                        <span className="text-body-bold text-default-font">Tên sân con *</span>
                        <input
                          className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-body"
                          value={courtName}
                          onChange={(e) => setCourtName(e.target.value)}
                          required
                        />
                      </label>

                      <div className="grid w-full grid-cols-2 gap-3 mobile:grid-cols-1">
                        <label className="flex flex-col gap-1.5">
                          <span className="text-body-bold text-default-font">Loại môn thể thao *</span>
                          <select
                            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-body"
                            value={courtSportId}
                            onChange={(e) => {
                              const nextSportId = Number(e.target.value);
                              setCourtSportId(nextSportId);
                              const nextSport = sports.find((s) => s.id === nextSportId);
                              const allowed = nextSport ? SPORT_MATCH_FORMATS[nextSport.code] ?? [] : [];
                              setCourtMatchFormats((prev) => {
                                const kept = prev.filter((fmt) => allowed.includes(fmt));
                                return kept.length > 0 ? kept : allowed.slice(0, 2);
                              });
                            }}
                          >
                            {sports.map((sport) => (
                              <option key={sport.id} value={sport.id}>
                                {sport.name}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="flex flex-col gap-1.5">
                          <span className="text-body-bold text-default-font">Trạng thái sân</span>
                          <select
                            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-body"
                            value={courtStatus}
                            onChange={(e) => setCourtStatus(e.target.value as CourtStatus)}
                          >
                            <option value="ACTIVE">Đang hoạt động</option>
                            <option value="MAINTENANCE">Đang bảo trì</option>
                            <option value="INACTIVE">Tạm ngưng</option>
                          </select>
                        </label>
                      </div>

                      {availableMatchFormats.length > 0 && (
                        <fieldset className="flex w-full flex-col gap-2">
                          <legend className="text-body-bold text-default-font">
                            Loại đấu hỗ trợ *
                          </legend>
                          <div className="flex flex-wrap gap-2">
                            {availableMatchFormats.map((format) => {
                              const checked = courtMatchFormats.includes(format);
                              return (
                                <label
                                  key={format}
                                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-caption-bold transition ${
                                    checked
                                      ? "border-[#1f5eff] bg-[#eff6ff] text-[#1f5eff]"
                                      : "border-neutral-border bg-white text-default-font hover:bg-neutral-50"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setCourtMatchFormats((current) =>
                                        current.includes(format)
                                          ? current.filter((item) => item !== format)
                                          : [...current, format],
                                      )
                                    }
                                    className="h-4 w-4 accent-[#1f5eff]"
                                  />
                                  <span>{format}</span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>
                      )}

                      <label className="flex w-full flex-col gap-1.5">
                        <span className="text-body-bold text-default-font">Loại mặt sân</span>
                        <input
                          className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-body"
                          value={surfaceType}
                          onChange={(e) => setSurfaceType(e.target.value)}
                          placeholder="VD: Thảm PVC tiêu chuẩn"
                        />
                      </label>

                      <div className="flex w-full flex-wrap items-center justify-between gap-3 pt-1">
                        <Button type="submit" disabled={savingCourt || deletingCourt}>
                          {savingCourt ? "Đang lưu..." : "Lưu thông tin sân con"}
                        </Button>
                        {!confirmDeleteCourt && (
                          <button
                            type="button"
                            disabled={savingCourt || deletingCourt}
                            onClick={() => setConfirmDeleteCourt(true)}
                            className="rounded-lg border border-error-300 bg-white px-4 py-2 text-body-bold text-error-700 transition hover:bg-error-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-error-600"
                          >
                            Xóa sân con
                          </button>
                        )}
                      </div>

                      {confirmDeleteCourt && (
                        <div
                          role="alert"
                          className="flex w-full flex-col gap-3 rounded-lg border border-error-300 bg-error-50 p-4"
                        >
                          <p className="text-body-bold text-error-800">
                            Xác nhận xóa sân con &ldquo;{selectedCourt.name}&rdquo;?
                          </p>
                          <p className="text-caption text-error-700">
                            Hành động này sẽ xóa vĩnh viễn sân con, toàn bộ khung giờ trống và lịch tự động của sân.
                            Chỉ thực hiện được khi sân chưa từng có lịch sử đặt sân.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={deletingCourt}
                              onClick={() => { void handleDeleteCourt(); }}
                              className="rounded-lg bg-error-600 px-4 py-2 text-caption-bold text-white transition hover:bg-error-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-error-600"
                            >
                              {deletingCourt ? "Đang xóa..." : "Xác nhận xóa sân"}
                            </button>
                            <button
                              type="button"
                              disabled={deletingCourt}
                              onClick={() => setConfirmDeleteCourt(false)}
                              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-caption-bold text-default-font hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      )}
                    </form>

                    <form
                      onSubmit={handleBatchPricing}
                      className="flex min-w-0 flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4"
                    >
                      <h3 className="w-full text-heading-3 font-heading-3 text-default-font">
                        Quản lý giá thuê sân
                      </h3>

                      {priceSummary.length === 0 ? (
                        <p className="text-body text-neutral-600">
                          Sân này chưa có khung giờ (slot) nào. Hãy mở khung giờ ở trang Lịch trống &amp; bảo trì.
                        </p>
                      ) : (
                        <div className="flex w-full flex-col gap-2">
                          {priceSummary.map((item) => (
                            <div
                              key={item.price}
                              className="flex items-center justify-between rounded-md border border-neutral-border bg-neutral-50 px-3 py-2 text-body"
                            >
                              <span className="font-medium text-default-font">{formatVnd(item.price)} / slot</span>
                              <span className="text-caption text-neutral-600">
                                {item.available} trống / {item.total} tổng slot
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="grid w-full grid-cols-2 gap-3 border-t border-neutral-border pt-4 mobile:grid-cols-1">
                        <label className="flex flex-col gap-1">
                          <span className="text-caption-bold text-default-font">Từ ngày</span>
                          <input
                            type="date"
                            className="rounded-md border border-neutral-300 px-3 py-2 text-body"
                            value={fromDate}
                            onChange={(e) => setFromDate(e.target.value)}
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="text-caption-bold text-default-font">Đến ngày (tùy chọn)</span>
                          <input
                            type="date"
                            className="rounded-md border border-neutral-300 px-3 py-2 text-body"
                            value={toDate}
                            onChange={(e) => setToDate(e.target.value)}
                          />
                        </label>
                      </div>

                      <div className="grid w-full grid-cols-2 gap-3">
                        <label className="flex flex-col gap-1">
                          <span className="text-caption-bold text-default-font">Từ giờ (0–23)</span>
                          <input
                            type="number"
                            min={0}
                            max={23}
                            className="rounded-md border border-neutral-300 px-3 py-2 text-body"
                            value={startHour}
                            onChange={(e) => setStartHour(e.target.value)}
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="text-caption-bold text-default-font">Đến giờ (1–24)</span>
                          <input
                            type="number"
                            min={1}
                            max={24}
                            className="rounded-md border border-neutral-300 px-3 py-2 text-body"
                            value={endHour}
                            onChange={(e) => setEndHour(e.target.value)}
                          />
                        </label>
                      </div>

                      <label className="flex w-full flex-col gap-1">
                        <span className="text-body-bold text-default-font">Giá mới (VND/slot) *</span>
                        <input
                          type="number"
                          min={1000}
                          step={1000}
                          className="rounded-md border border-neutral-300 px-3 py-2.5 text-body"
                          value={newPrice}
                          onChange={(e) => setNewPrice(e.target.value)}
                          required
                        />
                      </label>

                      <p className="text-caption text-neutral-600">
                        Chỉ cập nhật giá trên các slot trống khớp điều kiện; các lượt đặt đã xác nhận được giữ nguyên giá.
                      </p>

                      <Button type="submit" disabled={savingPricing}>
                        {savingPricing ? "Đang cập nhật..." : "Áp dụng giá cho các slot trống"}
                      </Button>
                    </form>
                  </div>
                </div>
              ) : (
                <div className="flex min-w-0 flex-col items-start gap-3 rounded-xl border border-neutral-border bg-white p-6 text-body text-neutral-600">
                  <p>Chọn một sân con ở danh sách bên trái để xem thông tin và chỉnh sửa bảng giá.</p>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default PartnerCourtsPricing;
