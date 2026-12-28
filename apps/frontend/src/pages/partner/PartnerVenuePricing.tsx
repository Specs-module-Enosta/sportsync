"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  batchUpdateCourtPricing,
  formatVnd,
  getActiveSports,
  getOwnerCourts,
  todayVietnamDate,
  updateCourt,
  type ActiveSport,
  type OwnerCourt,
} from "@/lib/courts-api";

type CourtStatus = "ACTIVE" | "MAINTENANCE" | "INACTIVE";

function normalizeCourtStatus(status: string): CourtStatus {
  if (status === "MAINTENANCE" || status === "INACTIVE") return status;
  return "ACTIVE";
}

function courtStatusLabel(status: string): string {
  if (status === "ACTIVE") return "Đang hoạt động";
  if (status === "MAINTENANCE") return "Đang bảo trì";
  return "Tạm ngưng";
}

function PartnerCourtsPricing() {
  const navigate = useNavigate();
  const [courts, setCourts] = useState<OwnerCourt[]>([]);
  const [sports, setSports] = useState<ActiveSport[]>([]);
  const [sportFilter, setSportFilter] = useState<number | "ALL">("ALL");
  const [selectedCourtId, setSelectedCourtId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const loading = loadedKey !== reloadKey;

  const [courtName, setCourtName] = useState("");
  const [courtSportId, setCourtSportId] = useState<number>(0);
  const [surfaceType, setSurfaceType] = useState("");
  const [courtStatus, setCourtStatus] = useState<CourtStatus>("ACTIVE");

  // Batch pricing update for unbooked slots
  const [newPrice, setNewPrice] = useState("120000");
  const [fromDate, setFromDate] = useState(todayVietnamDate());
  const [toDate, setToDate] = useState("");
  const [startHour, setStartHour] = useState("17");
  const [endHour, setEndHour] = useState("22");

  const [savingCourt, setSavingCourt] = useState(false);
  const [savingPricing, setSavingPricing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function syncForm(court: OwnerCourt) {
    setSelectedCourtId(court.id);
    setCourtName(court.name);
    setCourtSportId(court.sport.id);
    setSurfaceType(court.surfaceType ?? "");
    setCourtStatus(normalizeCourtStatus(court.status));
  }

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getOwnerCourts(controller.signal), getActiveSports(controller.signal)])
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

  const visibleCourts =
    sportFilter === "ALL" ? courts : courts.filter((c) => c.sport.id === sportFilter);
  const selectedCourt =
    courts.find((c) => c.id === selectedCourtId) ?? visibleCourts[0] ?? null;

  async function handleSaveCourt(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourt) return;
    setError("");
    setNotice("");
    setSavingCourt(true);
    try {
      await updateCourt(selectedCourt.id, {
        name: courtName.trim(),
        sportId: courtSportId,
        surfaceType: surfaceType.trim() || null,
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
        <Button variant="secondary" onClick={() => navigate("/doi-tac/tong-quan")}>
          Tổng quan
        </Button>
        <Button variant="secondary" onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>
          Thông tin cụm sân
        </Button>
        <Button variant="secondary" onClick={() => navigate("/doi-tac/lich-trong-bao-tri")}>
          Khung giờ khả dụng
        </Button>
        <Button onClick={() => navigate("/doi-tac/them-san")}>+ Thêm sân con</Button>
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
          <div className="flex w-full items-center justify-between rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-body-bold text-error-800">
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
              <Button onClick={() => navigate("/doi-tac/them-san")}>+ Đăng ký sân con</Button>
              <Button variant="secondary" onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>
                Xem thông tin cụm sân
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex w-full flex-wrap gap-2">
              <Button
                variant={sportFilter === "ALL" ? "primary" : "secondary"}
                onClick={() => setSportFilter("ALL")}
              >
                Tất cả ({courts.length})
              </Button>
              {sports
                .filter((s) => courts.some((c) => c.sport.id === s.id))
                .map((sport) => (
                  <Button
                    key={sport.id}
                    variant={sportFilter === sport.id ? "primary" : "secondary"}
                    onClick={() => setSportFilter(sport.id)}
                  >
                    {sport.name} ({courts.filter((c) => c.sport.id === sport.id).length})
                  </Button>
                ))}
            </div>

            <div className="flex w-full flex-wrap gap-2">
              {visibleCourts.map((court) => {
                const active = selectedCourt?.id === court.id;
                return (
                  <button
                    key={court.id}
                    type="button"
                    onClick={() => {
                      syncForm(court);
                      setNotice("");
                      setError("");
                    }}
                    className={`cursor-pointer rounded-lg border px-4 py-2.5 text-left transition ${
                      active
                        ? "border-[#1f5eff] bg-[#1f5eff] text-white"
                        : "border-neutral-border bg-white text-default-font hover:bg-neutral-50"
                    }`}
                  >
                    <div className="text-body-bold font-body-bold">{court.name}</div>
                    <div className={`text-caption ${active ? "text-white/90" : "text-neutral-600"}`}>
                      {court.venue.name} · {court.sport.name} · {courtStatusLabel(court.status)}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedCourt && (
              <section className="grid w-full grid-cols-2 items-start gap-6 mobile:grid-cols-1 mobile:gap-4">
                <form
                  onSubmit={handleSaveCourt}
                  className="flex min-w-0 flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4"
                >
                  <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                    Chỉnh sửa sân con: {selectedCourt.name}
                  </h2>
                  <p className="text-caption text-neutral-600">
                    Cụm sân: {selectedCourt.venue.name} ({selectedCourt.venue.areaName})
                  </p>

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
                        onChange={(e) => setCourtSportId(Number(e.target.value))}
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

                  <label className="flex w-full flex-col gap-1.5">
                    <span className="text-body-bold text-default-font">Loại mặt sân</span>
                    <input
                      className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-body"
                      value={surfaceType}
                      onChange={(e) => setSurfaceType(e.target.value)}
                      placeholder="VD: Thảm PVC tiêu chuẩn"
                    />
                  </label>

                  <Button type="submit" disabled={savingCourt}>
                    {savingCourt ? "Đang lưu..." : "Lưu thông tin sân con"}
                  </Button>
                </form>

                <form
                  onSubmit={handleBatchPricing}
                  className="flex min-w-0 flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4"
                >
                  <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                    Quản lý giá thuê sân ({selectedCourt.name})
                  </h2>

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
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default PartnerCourtsPricing;
