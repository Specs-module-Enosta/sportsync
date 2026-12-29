"use client";

import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import { LocationPicker } from "@/ui/components/VenueMap";
import {
  createCourt,
  createVenue,
  deleteVenue,
  getActiveSports,
  getOwnerVenues,
  updateVenue,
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
  const [city, setCity] = useState("Da Nang");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [status, setStatus] = useState("PENDING_REVIEW");

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function fillForm(venue: OwnerVenue) {
    setCreating(false);
    setConfirmDelete(false);
    setSelectedId(venue.id);
    setName(venue.name);
    setAddress(venue.address);
    setAreaName(venue.areaName);
    setCity(venue.city);
    setLatitude(venue.latitude ?? null);
    setLongitude(venue.longitude ?? null);
    setStatus(venue.status);
  }

  function startCreating() {
    setCreating(true);
    setConfirmDelete(false);
    setSelectedId("");
    setName("");
    setAddress("");
    setAreaName("");
    setCity("Da Nang");
    setLatitude(null);
    setLongitude(null);
    setStatus("PENDING_REVIEW");
    setSelectedSportIds(sports[0] ? [sports[0].id] : []);
    setSportCourtCounts(sports[0] ? { [sports[0].id]: 1 } : {});
    setError("");
    setNotice("");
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
    if (!creating && !selectedId) return;
    setError("");
    setNotice("");
    if (!name.trim() || !address.trim() || !areaName.trim()) {
      setError("Vui lòng nhập đầy đủ tên cụm sân, địa chỉ và khu vực.");
      return;
    }
    if (creating && sports.length > 0 && selectedSportIds.length === 0) {
      setError("Vui lòng chọn ít nhất 1 môn thể thao cho cụm sân.");
      return;
    }
    setSaving(true);
    try {
      const fields = {
        name: name.trim(),
        address: address.trim(),
        areaName: areaName.trim(),
        city: city.trim() || "Da Nang",
        ...(latitude !== null && longitude !== null ? { latitude, longitude } : {}),
      };
      if (creating) {
        const created = await createVenue(fields);
        let createdCourtCount = 0;
        const selectedNames: string[] = [];
        for (const sid of selectedSportIds) {
          const sport = sports.find((item) => item.id === sid);
          if (!sport) continue;
          const meta = SPORT_META[sport.code];
          const label = meta?.label ?? sport.name;
          selectedNames.push(label);
          const count = Math.max(1, Math.min(20, sportCourtCounts[sid] ?? 1));
          for (let index = 1; index <= count; index += 1) {
            await createCourt({
              venueId: created.id,
              sportId: sport.id,
              name: `${label} ${index}`,
              ...(meta?.defaultFormats ? { matchFormats: meta.defaultFormats } : {}),
            });
            createdCourtCount += 1;
          }
        }
        setCreating(false);
        setSelectedId(created.id);
        setNotice(
          createdCourtCount > 0
            ? `Đã gửi đăng ký cụm sân "${created.name}" kèm ${createdCourtCount} sân con (${selectedNames.join(", ")}). Chờ quản trị viên duyệt trước khi nhận đặt chỗ.`
            : `Đã gửi đăng ký cụm sân "${created.name}". Chờ quản trị viên duyệt trước khi nhận đặt chỗ.`,
        );
      } else {
        const updated = await updateVenue(selectedId, fields);
        setSelectedId(updated.id);
        setNotice(
          `Đã cập nhật cụm sân "${updated.name}". Chờ quản trị viên duyệt trước khi nhận đặt chỗ.`,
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
    if (creating || !selectedId || deleting) return;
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
      <AppHeader mode="partner" />
      <div className="flex w-full items-center justify-end gap-3 bg-white px-8 py-3 mobile:flex-wrap mobile:justify-start mobile:px-4">
        <Button variant="secondary" onClick={() => navigate("/doi-tac/tong-quan")}>
          Tổng quan
        </Button>
        <Button variant="secondary" onClick={() => navigate("/doi-tac/san-bang-gia")}>
          Sân con &amp; bảng giá
        </Button>
        <Button onClick={() => navigate("/doi-tac/lich-trong-bao-tri")}>
          Khung giờ khả dụng
        </Button>
      </div>

      <main className="mx-auto flex w-full max-w-[1024px] flex-col items-start gap-5 px-8 py-7 mobile:px-4">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-heading-2 font-heading-2 text-default-font">
              Quản lý thông tin cụm sân
            </h1>
            <p className="text-body font-body text-neutral-600">
              Đăng ký cụm sân hoặc cập nhật thông tin. Thay đổi cụm sân đã duyệt sẽ cần duyệt lại.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => navigate("/doi-tac/san-bang-gia")}>
              Quay lại Sân &amp; bảng giá
            </Button>
            <Button variant="secondary" onClick={() => navigate("/doi-tac/them-san")}>
              + Thêm sân con
            </Button>
            <Button onClick={startCreating}>+ Đăng ký cụm sân</Button>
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
            Bạn chưa có cụm sân. Chọn “+ Đăng ký cụm sân” để khai báo và gửi quản trị viên duyệt.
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

              <label className="flex w-full flex-col gap-1.5">
                <span className="text-body-bold font-body-bold text-default-font">
                  Địa chỉ chi tiết *
                </span>
                <input
                  className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-body text-default-font"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setLatitude(null);
                    setLongitude(null);
                  }}
                  placeholder="Số nhà, đường, phường"
                  required
                />
              </label>

              <div className="grid w-full grid-cols-3 gap-4 mobile:grid-cols-1">
                <label className="flex flex-col gap-1.5">
                  <span className="text-body-bold font-body-bold text-default-font">
                    Quận / Khu vực *
                  </span>
                  <input
                    className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-body text-default-font"
                    value={areaName}
                    onChange={(e) => {
                      setAreaName(e.target.value);
                      setLatitude(null);
                      setLongitude(null);
                    }}
                    placeholder="VD: Hải Châu"
                    required
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-body-bold font-body-bold text-default-font">Thành phố</span>
                  <input
                    className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-body text-default-font"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      setLatitude(null);
                      setLongitude(null);
                    }}
                  />
                </label>

                <p className="self-end pb-2 text-body text-neutral-600" role="status">
                  Trạng thái:{" "}
                  {status === "ACTIVE"
                    ? "Đã duyệt"
                    : status === "CLOSED"
                      ? "Đang tạm đóng (mở lại tại trang Tổng quan)"
                      : status === "PENDING_REVIEW"
                        ? "Chờ duyệt"
                        : "Bị từ chối / tạm ngưng — lưu thay đổi để gửi duyệt lại"}
                </p>
              </div>

              <div className="flex w-full flex-col gap-2">
                <span className="text-body-bold font-body-bold text-default-font">
                  Vị trí trên bản đồ
                </span>
                <p className="text-caption text-neutral-600">
                  Chỉ cần nhập địa chỉ: hệ thống tự định vị khi đăng ký. Sân chỉ hiện trên bản đồ
                  sau khi quản trị viên duyệt. Nếu vị trí chưa chính xác, bấm lên bản đồ để chỉnh ghim.
                </p>
                <LocationPicker
                  value={latitude !== null && longitude !== null ? { lat: latitude, lng: longitude } : null}
                  onChange={(next) => {
                    setLatitude(next.lat);
                    setLongitude(next.lng);
                  }}
                />
                <p className="text-caption text-neutral-600" role="status">
                  {latitude !== null && longitude !== null
                    ? `Tọa độ đã chọn: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
                    : "Hệ thống sẽ tự định vị theo địa chỉ khi lưu."}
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
                                max={20}
                                value={count}
                                onChange={(e) => {
                                  const next = Math.max(1, Math.min(20, Number(e.target.value) || 1));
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
                <Button type="submit" disabled={saving || deleting}>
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
