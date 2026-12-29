"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import { LocationPicker } from "@/ui/components/VenueMap";
import { showToast } from "@/lib/toast";
import {
  createVenue,
  deleteVenue,
  getActiveSports,
  getOwnerVenues,
  resolveVenueLocation,
  updateVenue,
  uploadVenueImage,
  type ActiveSport,
  type OwnerVenue,
} from "@/lib/courts-api";

const CORE_SPORT_CODES = ["BADMINTON", "PICKLEBALL", "FOOTBALL"] as const;

const SPORT_META: Record<string, { label: string; hint: string; defaultFormats: string[] }> = {
  BADMINTON: { label: "Cầu lông", hint: "Đánh đơn, đánh đôi", defaultFormats: ["1v1", "2v2"] },
  PICKLEBALL: { label: "Pickleball", hint: "Sân tiêu chuẩn", defaultFormats: ["1v1", "2v2"] },
  FOOTBALL: { label: "Bóng đá", hint: "Sân 5 / 7 / 11 người", defaultFormats: ["5v5", "7v7"] },
};

function selectCoreSports(list: ActiveSport[]): ActiveSport[] {
  const core = CORE_SPORT_CODES
    .map((code) => list.find((s) => s.code === code))
    .filter((s): s is ActiveSport => Boolean(s));
  return core.length > 0 ? core : list;
}

function PartnerVenueInfo() {
  const navigate = useNavigate();
  const location = useLocation();
  const openCreateOnLoad = new URLSearchParams(location.search).get("create") === "1";
  const [venues, setVenues] = useState<OwnerVenue[]>([]);
  const [sports, setSports] = useState<ActiveSport[]>([]);
  const [selectedSportIds, setSelectedSportIds] = useState<number[]>([]);
  const [sportCourtCounts, setSportCourtCounts] = useState<Record<number, number>>({});
  const [selectedId, setSelectedId] = useState<string>("");
  const [creating, setCreating] = useState(openCreateOnLoad);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const loading = loadedKey !== reloadKey;

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [areaName, setAreaName] = useState("");
  const [city, setCity] = useState("");
  const [openTime, setOpenTime] = useState("00:00");
  const [closeTime, setCloseTime] = useState("24:00");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [status, setStatus] = useState("PENDING_REVIEW");
  const [venueImage, setVenueImage] = useState<File | null>(null);
  const imagePreview = useMemo(() => venueImage ? URL.createObjectURL(venueImage) : null, [venueImage]);
  useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview); }, [imagePreview]);

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [locationError, setLocationError] = useState("");
  const [resolvingLocation, setResolvingLocation] = useState(false);
  const [resolvedQuery, setResolvedQuery] = useState("");
  const locationRequest = useRef<AbortController | null>(null);
  const locationResolved = resolvedQuery === address.trim() && Boolean(areaName && city) &&
    latitude !== null && longitude !== null;

  useEffect(() => () => locationRequest.current?.abort(), []);

  function fillForm(venue: OwnerVenue) {
    locationRequest.current?.abort();
    locationRequest.current = null;
    setResolvingLocation(false);
    setLocationError("");
    setCreating(false);
    setConfirmDelete(false);
    setSelectedId(venue.id);
    setName(venue.name);
    const normalizedAddress = venue.address.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/đ/g, "d");
    const query = [venue.address, ...[venue.areaName, venue.city].filter((part) =>
      !normalizedAddress.includes(part.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/đ/g, "d")))].join(", ");
    setAddress(query);
    setResolvedQuery(venue.latitude !== null && venue.longitude !== null ? query : "");
    setAreaName(venue.areaName);
    setCity(venue.city);
    setOpenTime(venue.openTime);
    setCloseTime(venue.closeTime);
    setLatitude(venue.latitude ?? null);
    setLongitude(venue.longitude ?? null);
    setStatus(venue.status);
    setVenueImage(null);
  }

  function changeLocationQuery(query: string) {
    locationRequest.current?.abort();
    locationRequest.current = null;
    setResolvingLocation(false);
    setAddress(query);
    setResolvedQuery("");
    setLatitude(null);
    setLongitude(null);
    setAreaName("");
    setCity("");
    setLocationError("");
  }

  async function locate(input: { query: string } | { latitude: number; longitude: number }): Promise<boolean> {
    if ("query" in input && input.query.trim().length < 3) {
      setLocationError("Vui lòng nhập địa chỉ đầy đủ hoặc Plus Code kèm khu vực/thành phố.");
      return false;
    }
    locationRequest.current?.abort();
    const controller = new AbortController();
    locationRequest.current = controller;
    setResolvingLocation(true);
    setResolvedQuery("");
    setLocationError("");
    try {
      const place = await resolveVenueLocation(input, controller.signal);
      if (controller.signal.aborted || locationRequest.current !== controller) return false;
      setAddress(place.address);
      setResolvedQuery(place.address);
      setAreaName(place.areaName);
      setCity(place.city);
      setLatitude(place.latitude);
      setLongitude(place.longitude);
      setError("");
      return true;
    } catch (cause: unknown) {
      if (!controller.signal.aborted && locationRequest.current === controller) {
        if (!("query" in input)) {
          setLatitude(null);
          setLongitude(null);
        }
        setLocationError(cause instanceof Error ? cause.message : "Không thể định vị địa điểm. Vui lòng thử lại.");
      }
      return false;
    } finally {
      if (locationRequest.current === controller) {
        locationRequest.current = null;
        setResolvingLocation(false);
      }
    }
  }

  function toggleSportSelection(id: number) {
    setSelectedSportIds((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }
      setSportCourtCounts((counts) => ({ ...counts, [id]: counts[id] ?? 1 }));
      return [...current, id];
    });
  }

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getOwnerVenues(controller.signal), getActiveSports(controller.signal)])
      .then(([list, sportList]) => {
        const coreSports = selectCoreSports(sportList);
        setVenues(list);
        setSports(coreSports);
        setError("");
        const next = list.find((v) => v.id === selectedId) ?? list[0] ?? null;
        if (creating) {
          if (selectedSportIds.length === 0 && coreSports[0]) {
            setSelectedSportIds([coreSports[0].id]);
            setSportCourtCounts({ [coreSports[0].id]: 1 });
          }
        } else {
          if (next) fillForm(next);
          else setSelectedId("");
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Không thể tải danh sách cụm sân.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(reloadKey);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving || deleting || resolvingLocation) return;
    if (!creating && !selectedId) return;
    setError("");
    setNotice("");
    if (!name.trim() || !address.trim()) {
      setError("Vui lòng nhập tên cụm sân và địa điểm trên bản đồ.");
      return;
    }
    if (creating && sports.length > 0 && selectedSportIds.length === 0) {
      setError("Vui lòng chọn ít nhất 1 môn thể thao cho cụm sân.");
      return;
    }
    if (closeTime <= openTime) {
      setError("Giờ đóng cửa phải sau giờ mở cửa."); return;
    }
    if (creating && selectedSportIds.some((id) =>
      !Number.isInteger(sportCourtCounts[id]) || sportCourtCounts[id]! < 1 || sportCourtCounts[id]! > 100)) {
      setError("Số sân con phải là số nguyên từ 1 đến 100 cho mỗi môn."); return;
    }
    if (!locationResolved) {
      if (await locate({ query: address.trim() })) {
        setNotice("Đã định vị địa điểm. Hãy kiểm tra ghim trên bản đồ rồi bấm lưu để xác nhận.");
      }
      return;
    }
    setSaving(true);
    try {
      const fields = {
        name: name.trim(),
        address: address.trim(),
        areaName: areaName.trim(),
        city: city.trim(),
        openTime,
        closeTime,
        ...(latitude !== null && longitude !== null ? { latitude, longitude } : {}),
      };
      if (creating) {
        const courts = selectedSportIds.map((sid) => {
          const sport = sports.find((item) => item.id === sid)!;
          return { sportId: sid, count: sportCourtCounts[sid]!,
            matchFormats: SPORT_META[sport.code]?.defaultFormats };
        });
        const created = await createVenue({ ...fields, courts }, venueImage ?? undefined);
        const createdCourtCount = courts.reduce((sum, court) => sum + court.count, 0);
        showToast(
          createdCourtCount > 0
            ? `Đã đăng ký và tự động duyệt cụm sân "${created.name}" kèm ${createdCourtCount} sân con.`
            : `Đã đăng ký và tự động duyệt cụm sân "${created.name}".`,
        );
        navigate("/doi-tac/them-san", {
          state: { venueId: created.id, sportId: selectedSportIds[0] ? String(selectedSportIds[0]) : "" },
        });
        return;
      } else {
        let updated = await updateVenue(selectedId, fields);
        if (venueImage) updated = await uploadVenueImage(selectedId, venueImage);
        setSelectedId(updated.id);
        setNotice(
          `Đã cập nhật cụm sân "${updated.name}".`,
        );
      }
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể lưu thông tin cụm sân.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteVenue() {
    if (creating || !selectedId || deleting || resolvingLocation) return;
    setError("");
    setNotice("");
    setDeleting(true);
    try {
      const deleted = await deleteVenue(selectedId);
      setConfirmDelete(false);
      setSelectedId("");
      setNotice(
        `Đã xóa cụm sân "${deleted.name}" cùng toàn bộ sân con và khung giờ trống bên trong.`,
      );
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể xóa cụm sân.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex h-full min-h-screen w-full flex-col items-start bg-[#f2f7fd]">
      <AppHeader mode="partner" hasVenues={venues.length > 0} />

      <main className="mx-auto flex w-full max-w-[1024px] flex-col items-start gap-5 px-8 py-7 mobile:px-4">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-heading-2 font-heading-2 text-default-font">
              Quản lý thông tin cụm sân
            </h1>
            <p className="text-body font-body text-neutral-600">
              Đăng ký cụm sân được tự động duyệt. Giờ hoạt động áp dụng cho toàn bộ sân con.
            </p>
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
            Đang tải danh sách cụm sân...
          </div>
        ) : venues.length === 0 && !creating ? (
          <div className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">
            Bạn chưa có cụm sân. Đăng ký cụm sân mới từ trang Tổng quan để bắt đầu.
          </div>
        ) : (
          <>
            {venues.length > 0 && (
              <div className="flex w-full flex-wrap gap-2">
                {venues.map((v) => (
                  <Button
                    key={v.id}
                    variant={!creating && selectedId === v.id ? "primary" : "secondary"}
                    onClick={() => {
                      fillForm(v);
                      setNotice("");
                      setError("");
                    }}
                  >
                    {v.name} ({v.areaName})
                  </Button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex w-full flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4"
            >
              <h2 className="text-heading-3 font-heading-3 text-default-font">
                {creating ? "Đăng ký cụm sân mới" : "Chỉnh sửa thông tin cụm sân"}
              </h2>
              <label className="flex w-full flex-col gap-2 text-body-bold text-default-font">
                <span>Venue cover image (JPEG, PNG, WebP; max 5 MB)</span>
                <input type="file" accept="image/jpeg,image/png,image/webp"
                  className="w-full cursor-pointer rounded-lg border border-neutral-300 bg-white text-sm text-neutral-600 file:mr-4 file:cursor-pointer file:rounded-l-lg file:border-0 file:border-r file:border-neutral-300 file:bg-brand-50 file:px-4 file:py-3 file:text-sm file:font-semibold file:text-brand-700 hover:file:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  onChange={(event) => {
                  const next = event.target.files?.[0] ?? null;
                  if (next && next.size > 5 * 1024 * 1024) {
                    setError("Image must be 5 MB or smaller.");
                    event.target.value = "";
                    setVenueImage(null);
                    return;
                  }
                  setError("");
                  setVenueImage(next);
                }} />
              </label>
              {(imagePreview || (!venueImage && !creating && venues.find((item) => item.id === selectedId)?.imageUrl)) && (
                <img src={imagePreview ?? venues.find((item) => item.id === selectedId)?.imageUrl ?? ""}
                  alt="Venue image preview" className="h-48 w-full max-w-md rounded-lg object-cover" />
              )}
              <fieldset className="grid w-full grid-cols-2 gap-4 mobile:grid-cols-1">
                <legend className="mb-2 font-semibold">Giờ hoạt động của cụm sân (giờ Việt Nam)</legend>
                <label className="flex flex-col gap-2">Giờ mở cửa
                  <input type="text" required pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxLength={5}
                    placeholder="00:00" value={openTime} onChange={(event) => setOpenTime(event.target.value)}
                    className="rounded-md border border-neutral-300 px-3 py-2.5" />
                  <span className="text-caption text-neutral-600">Định dạng 24 giờ HH:mm, ví dụ 00:00 hoặc 18:30.</span>
                </label>
                <label className="flex flex-col gap-2">Giờ đóng cửa
                  <input type="text" required pattern="(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)" maxLength={5}
                    placeholder="24:00" value={closeTime} onChange={(event) => setCloseTime(event.target.value)}
                    className="rounded-md border border-neutral-300 px-3 py-2.5" />
                  <span className="text-caption text-neutral-600">HH:mm; nhập 24:00 nếu mở đến hết ngày. Ngoài giờ sẽ khóa trên lịch.</span>
                </label>
              </fieldset>

              <label className="flex w-full flex-col gap-1.5">
                <span className="text-body-bold font-body-bold text-default-font">
                  Tên cụm sân *
                </span>
                <input
                  className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-body text-default-font"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Cụm sân Tuyên Sơn Sport"
                  required
                />
              </label>

              <div className="flex w-full flex-col gap-2">
                <label htmlFor="venue-location" className="text-body-bold font-body-bold text-default-font">
                  Địa điểm trên bản đồ *
                </label>
                <div className="flex w-full items-start gap-3 mobile:flex-col">
                  <input
                    id="venue-location"
                    className="min-w-0 flex-1 rounded-md border border-neutral-300 px-3 py-2.5 text-body text-default-font mobile:w-full"
                    value={address}
                    onChange={(event) => changeLocationQuery(event.target.value)}
                    onBlur={() => {
                      if (address.trim() && !locationResolved && !resolvingLocation && !saving && !deleting) {
                        void locate({ query: address.trim() });
                      }
                    }}
                    placeholder="VD: 3658+HF Hải Châu, Đà Nẵng, Việt Nam"
                    maxLength={500}
                    required
                    disabled={saving || deleting}
                    aria-invalid={Boolean(locationError)}
                    aria-describedby="venue-location-status"
                  />
                  <Button type="button" variant="secondary" disabled={resolvingLocation || saving || deleting || !address.trim()}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => void locate({ query: address.trim() })}>
                    {resolvingLocation ? "Đang định vị…" : "Tìm trên bản đồ"}
                  </Button>
                </div>
                <p id="venue-location-status" role={locationError ? "alert" : "status"} className={`text-caption ${locationError ? "text-error-700" : "text-neutral-600"}`}>
                  {locationError || (resolvingLocation ? "Đang xác định địa điểm…"
                    : locationResolved ? `Đã định vị · ${areaName}, ${city}. Vui lòng kiểm tra ghim trên bản đồ.`
                      : "Chưa xác nhận vị trí. Nhập địa điểm hoặc bấm lên bản đồ để chọn.")}
                </p>
              </div>

              {!creating && <p className="text-body text-neutral-600" role="status">
                  Trạng thái:{" "}
                  {status === "ACTIVE"
                    ? "Đã duyệt"
                    : status === "CLOSED"
                      ? "Đang tạm đóng (mở lại tại trang Tổng quan)"
                      : status === "PENDING_REVIEW"
                        ? "Chờ duyệt"
                        : "Bị từ chối / tạm ngưng — liên hệ quản trị viên"}
              </p>}

              <div className="flex w-full flex-col gap-2">
                <span className="text-body-bold font-body-bold text-default-font">
                  Vị trí trên bản đồ
                </span>
                <LocationPicker
                  value={latitude !== null && longitude !== null ? { lat: latitude, lng: longitude } : null}
                  onChange={(next) => {
                    if (saving || deleting || resolvingLocation) return;
                    setLatitude(next.lat);
                    setLongitude(next.lng);
                    void locate({ latitude: next.lat, longitude: next.lng });
                  }}
                />
                <p className="text-caption text-neutral-600" role="status">
                  {latitude !== null && longitude !== null
                    ? `Tọa độ đã chọn: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
                    : "Chưa có ghim được xác nhận."}
                </p>
              </div>

              {creating && sports.length > 0 && (
                <fieldset className="flex w-full flex-col gap-3 rounded-xl border border-neutral-border bg-neutral-50/70 p-4">
                  <legend className="px-1 text-body-bold font-body-bold text-default-font">
                    Chọn môn thể thao của cụm sân (3 môn hỗ trợ) *
                  </legend>
                  <p className="text-caption text-neutral-600">
                    Chọn 1, 2 hoặc cả 3 môn thể thao và nhập số sân con khởi tạo cho mỗi môn.
                  </p>
                  <div className="grid w-full grid-cols-3 gap-3 mobile:grid-cols-1">
                    {sports.map((sport) => {
                      const checked = selectedSportIds.includes(sport.id);
                      const meta = SPORT_META[sport.code];
                      const count = sportCourtCounts[sport.id] ?? 1;
                      return (
                        <div
                          key={sport.id}
                          className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition ${
                            checked
                              ? "border-[#1f5eff] bg-[#eff6ff] ring-1 ring-[#1f5eff]"
                              : "border-neutral-border bg-white"
                          }`}
                        >
                          <label className="flex cursor-pointer items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSportSelection(sport.id)}
                              className="mt-1 h-4 w-4 shrink-0 accent-[#1f5eff]"
                            />
                            <span className="flex flex-col">
                              <strong className="text-body-bold text-default-font">
                                {meta?.label ?? sport.name}
                              </strong>
                              {meta && (
                                <span className="text-caption text-neutral-600">{meta.hint}</span>
                              )}
                            </span>
                          </label>
                          {checked && (
                            <label className="flex items-center justify-between gap-2 border-t border-neutral-200 pt-2.5 text-caption-bold text-default-font">
                              <span>Số sân con</span>
                              <input
                                type="number"
                                min={1}
                                max={100}
                                step={1}
                                required
                                value={Number.isNaN(count) ? "" : count}
                                onChange={(e) => {
                                  const next = e.target.value === "" ? NaN : Number(e.target.value);
                                  setSportCourtCounts((prev) => ({ ...prev, [sport.id]: next }));
                                }}
                                className="w-20 rounded-md border border-neutral-300 bg-white px-2 py-1 text-center text-body"
                              />
                            </label>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <div className="flex w-full flex-wrap items-center justify-between gap-3 pt-2">
                <Button type="submit" disabled={saving || deleting || resolvingLocation}>
                  {saving
                    ? "Đang lưu..."
                    : creating
                      ? "Gửi đăng ký cụm sân"
                      : "Lưu thông tin cụm sân"}
                </Button>
                {!creating && selectedId && !confirmDelete && (
                  <button
                    type="button"
                    disabled={saving || deleting}
                    onClick={() => setConfirmDelete(true)}
                    className="rounded-lg border border-error-300 bg-white px-4 py-2 text-body-bold text-error-700 transition hover:bg-error-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-error-600"
                  >
                    Xóa cụm sân
                  </button>
                )}
              </div>

              {!creating && selectedId && confirmDelete && (
                <div
                  role="alert"
                  className="flex w-full flex-col gap-3 rounded-lg border border-error-300 bg-error-50 p-4"
                >
                  <p className="text-body-bold text-error-800">
                    Xác nhận xóa cụm sân &ldquo;{name}&rdquo;?
                  </p>
                  <p className="text-caption text-error-700">
                    Hành động này sẽ xóa vĩnh viễn cụm sân, toàn bộ sân con, khung giờ trống và lịch
                    tự động bên trong. Chỉ thực hiện được khi cụm sân chưa từng có lịch sử đặt sân
                    hoặc biên bản đối soát doanh thu.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => {
                        void handleDeleteVenue();
                      }}
                      className="rounded-lg bg-error-600 px-4 py-2 text-caption-bold text-white transition hover:bg-error-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-error-600"
                    >
                      {deleting ? "Đang xóa..." : "Xác nhận xóa cụm sân"}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-caption-bold text-default-font hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              )}
            </form>
          </>
        )}
      </main>
    </div>
  );
}

export default PartnerVenueInfo;
