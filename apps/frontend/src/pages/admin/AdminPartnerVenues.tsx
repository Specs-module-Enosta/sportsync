import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  adminStatusLabel,
  getAdminVenues,
  restoreAdminVenue,
  suspendAdminVenue,
  type AdminVenueRecord,
} from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, FilterButton, inputClass, smallInputClass } from "./AdminUi";

type StatusFilter = "ALL" | "PENDING_REVIEW" | "ACTIVE" | "INACTIVE";

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING_REVIEW", label: "Chờ duyệt" },
  { value: "ACTIVE", label: "Đang hoạt động" },
  { value: "INACTIVE", label: "Ngừng hoạt động" },
];

export default function AdminPartnerVenues() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [venues, setVenues] = useState<AdminVenueRecord[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${status}:${search}:${reloadKey}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getAdminVenues({ status, search }, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setVenues(list);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setVenues([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải danh sách cửa hàng đối tác.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(requestKey); });
    return () => controller.abort();
  }, [status, search, reloadKey, requestKey]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    setError("");
    setSearch(searchText.trim());
  }

  async function moderate(venue: AdminVenueRecord, action: "SUSPEND" | "RESTORE") {
    const note = notes[venue.id]?.trim() ?? "";
    if (!note) {
      setError("Vui lòng nhập lý do xử lý.");
      return;
    }
    setBusyId(venue.id);
    setError("");
    setNotice("");
    try {
      if (action === "SUSPEND") await suspendAdminVenue(venue.id, note);
      else await restoreAdminVenue(venue.id, note);
      setNotes((current) => ({ ...current, [venue.id]: "" }));
      setNotice(action === "SUSPEND" ? "Đã tạm ngừng đối tác. Lượt đặt mới bị chặn, lịch đã xác nhận không tự hủy." : "Đã khôi phục hoạt động cho đối tác.");
      setReloadKey((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể xử lý cụm sân.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminLayout title="Sân đối tác" description="Theo dõi cụm sân đối tác và tạm ngừng hoặc khôi phục hoạt động.">
      <form className="flex w-full flex-wrap gap-3" onSubmit={submitSearch}>
        <input
          className={`${inputClass} min-w-[240px] grow`}
          type="search"
          placeholder="Tìm theo tên cụm sân, địa chỉ hoặc email chủ sân"
          value={searchText}
          maxLength={100}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700">Tìm</button>
      </form>
      <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Lọc trạng thái cụm sân">
        {FILTERS.map((filter) => (
          <FilterButton key={filter.value} active={status === filter.value} onClick={() => { setStatus(filter.value); setNotice(""); setError(""); }}>
            {filter.label}
          </FilterButton>
        ))}
      </div>
      <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải cụm sân đối tác...</AdminLoading>
      ) : venues.length === 0 ? (
        error ? null : <AdminEmpty>Không tìm thấy cụm sân phù hợp.</AdminEmpty>
      ) : (
        <div className="flex w-full flex-col gap-4">
          {venues.map((venue) => {
            const suspended = venue.status === "INACTIVE" && Boolean(venue.suspendedAt);
            return (
              <article key={venue.id} className="flex w-full flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <div className="flex w-full flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-heading-3 font-heading-3 text-default-font">{venue.name}</h2>
                    <p className="text-body text-neutral-700">{venue.address} · {venue.areaName}, {venue.city}</p>
                    <p className="text-caption text-neutral-600">Chủ sân: {venue.ownerEmail || "Không cung cấp email"} · Tạo {formatVietnamDateTime(venue.createdAt)} · Mã: {venue.id}</p>
                  </div>
                  <span className={`rounded-md px-2 py-1 text-caption-bold ${venue.status === "ACTIVE" ? "bg-success-50 text-success-800" : venue.status === "PENDING_REVIEW" ? "bg-warning-50 text-warning-800" : "bg-error-50 text-error-700"}`}>
                    {adminStatusLabel(venue.status)}
                  </span>
                </div>

                {venue.suspensionReason && (
                  <p className="rounded-md border border-error-300 bg-error-50 px-3 py-2 text-caption text-error-800">
                    Lý do tạm ngừng: {venue.suspensionReason}{venue.suspendedAt ? ` · ${formatVietnamDateTime(venue.suspendedAt)}` : ""}
                  </p>
                )}
                {venue.reviewNote && (
                  <p className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-caption text-neutral-700">
                    Ghi chú duyệt hồ sơ: {venue.reviewNote}{venue.reviewedAt ? ` · ${formatVietnamDateTime(venue.reviewedAt)}` : ""}
                  </p>
                )}

                {venue.status === "PENDING_REVIEW" && (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50" onClick={() => navigate("/quan-tri/duyet-doi-tac")}>
                      Xem hồ sơ đối tác
                    </button>
                  </div>
                )}

                {(venue.status === "ACTIVE" || suspended) && (
                  <>
                    <p className="text-caption text-neutral-600">
                      {suspended
                        ? "Khôi phục chỉ thực hiện sau khi đã kiểm tra lại điều kiện hoạt động."
                        : "Tạm ngừng sẽ chặn lượt đặt mới; không tự hủy lịch đã xác nhận hoặc khoản thanh toán đang chờ."}
                    </p>
                    <input
                      className={smallInputClass}
                      placeholder={suspended ? "Lý do khôi phục hoạt động" : "Lý do tạm ngừng đối tác"}
                      maxLength={500}
                      value={notes[venue.id] ?? ""}
                      disabled={busyId === venue.id}
                      onChange={(event) => setNotes((current) => ({ ...current, [venue.id]: event.target.value }))}
                    />
                    <div className="flex flex-wrap gap-2">
                      {venue.status === "ACTIVE" && (
                        <button type="button" disabled={!!busyId} className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50" onClick={() => void moderate(venue, "SUSPEND")}>
                          {busyId === venue.id ? "Đang xử lý..." : "Tạm ngừng đối tác"}
                        </button>
                      )}
                      {suspended && (
                        <button type="button" disabled={!!busyId} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50" onClick={() => void moderate(venue, "RESTORE")}>
                          {busyId === venue.id ? "Đang xử lý..." : "Khôi phục hoạt động"}
                        </button>
                      )}
                    </div>
                  </>
                )}

                {venue.status === "INACTIVE" && !suspended && (
                  <p className="text-caption text-neutral-600">Cụm sân đã bị từ chối hoặc chưa được duyệt lại. Chủ sân cần cập nhật hồ sơ để gửi duyệt lại.</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
