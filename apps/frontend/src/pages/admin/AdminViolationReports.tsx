import { useEffect, useState, type FormEvent } from "react";
import {
  adminReportCategoryLabel,
  adminStatusLabel,
  getAdminViolationReports,
  updateAdminViolationReport,
  type AdminReport,
  type AdminReportCounts,
} from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, FilterButton, cardClass, inputClass } from "./AdminUi";

type StatusFilter = "ALL" | "PENDING" | "UNDER_VERIFICATION" | "CLOSED";

export default function AdminViolationReports() {
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [counts, setCounts] = useState<AdminReportCounts | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${status}:${search}:${reloadKey}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getAdminViolationReports({ status, search }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setReports(result.reports);
        setCounts(result.counts);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setReports([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải báo cáo vi phạm.");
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

  function changeFilter(next: StatusFilter) {
    setStatus(next);
    setSelectedId("");
    setNote("");
    setNotice("");
    setError("");
  }

  const active = reports.find((item) => item.id === selectedId) ?? reports[0] ?? null;

  async function updateStatus(report: AdminReport, next: "UNDER_VERIFICATION" | "CLOSED") {
    const trimmed = note.trim();
    if (!trimmed) {
      setError("Vui lòng nhập ghi chú xử lý.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateAdminViolationReport(report.id, next, trimmed);
      setNote("");
      setNotice(next === "UNDER_VERIFICATION" ? "Đã chuyển báo cáo sang trạng thái xác minh." : "Đã đóng báo cáo và lưu kết luận xử lý.");
      setReloadKey((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể xử lý báo cáo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminLayout title="Báo cáo vi phạm" description="Tiếp nhận, xác minh và đóng báo cáo vi phạm. Mọi thay đổi trạng thái tài khoản phải có lý do và được ghi lịch sử.">
      <form className="flex w-full flex-wrap gap-3" onSubmit={submitSearch}>
        <input
          className={`${inputClass} min-w-[240px] grow`}
          type="search"
          placeholder="Tìm theo nội dung, người báo cáo, người bị báo cáo hoặc mã"
          value={searchText}
          maxLength={100}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700">Tìm</button>
      </form>
      <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Lọc trạng thái báo cáo">
        <FilterButton active={status === "ALL"} onClick={() => changeFilter("ALL")}>Tất cả · {counts?.all ?? 0}</FilterButton>
        <FilterButton active={status === "PENDING"} onClick={() => changeFilter("PENDING")}>Chờ xử lý · {counts?.pending ?? 0}</FilterButton>
        <FilterButton active={status === "UNDER_VERIFICATION"} onClick={() => changeFilter("UNDER_VERIFICATION")}>Đang xác minh · {counts?.underVerification ?? 0}</FilterButton>
        <FilterButton active={status === "CLOSED"} onClick={() => changeFilter("CLOSED")}>Đã giải quyết · {counts?.closed ?? 0}</FilterButton>
      </div>
      <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải báo cáo vi phạm...</AdminLoading>
      ) : reports.length === 0 ? (
        error ? null : <AdminEmpty>Không có báo cáo vi phạm phù hợp.</AdminEmpty>
      ) : (
        <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5 mobile:grid-cols-1">
          <section className="flex min-w-0 flex-col gap-3">
            {reports.map((report) => (
              <button
                key={report.id}
                type="button"
                className={`flex w-full flex-col gap-1 rounded-2xl border bg-white px-4 py-4 text-left shadow-sm transition-colors hover:bg-neutral-50 ${active?.id === report.id ? "border-brand-600 ring-2 ring-brand-100" : "border-neutral-border"}`}
                onClick={() => { setSelectedId(report.id); setNote(""); setError(""); }}
              >
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <span className="text-body-bold text-default-font">{adminReportCategoryLabel(report.category)} · {report.reportedName || report.reportedEmail}</span>
                  <span className={`rounded-md px-2 py-0.5 text-caption-bold ${report.status === "CLOSED" ? "bg-success-50 text-success-800" : report.status === "UNDER_VERIFICATION" ? "bg-warning-50 text-warning-800" : "bg-error-50 text-error-700"}`}>
                    {adminStatusLabel(report.status)}
                  </span>
                </div>
                <span className="text-caption text-neutral-600">Mã báo cáo: {report.id} · Gửi {formatVietnamDateTime(report.createdAt)}</span>
                <span className="line-clamp-2 text-caption text-neutral-700">{report.description}</span>
              </button>
            ))}
          </section>

          <section className="flex min-w-0 flex-col gap-4">
            {active && (
              <>
                <div className={cardClass}>
                  <h2 className="text-heading-3 font-heading-3 text-default-font">{adminReportCategoryLabel(active.category)} · Báo cáo người chơi</h2>
                  <p className="text-body text-default-font">Người bị báo cáo: {active.reportedName || active.reportedEmail} ({active.reportedEmail})</p>
                  <p className="text-body text-default-font">Người báo cáo: {active.reporterName || active.reporterEmail} ({active.reporterEmail})</p>
                  {active.venueName && <p className="text-body text-neutral-700">Đội / sân liên quan: {active.venueName}{active.matchRoomId ? ` · Mã đội: ${active.matchRoomId}` : ""}</p>}
                  <p className="text-body text-default-font">Nội dung: {active.description}</p>
                  <p className="text-caption text-neutral-600">Gửi lúc {formatVietnamDateTime(active.createdAt)}. Danh tính người báo cáo chỉ hiển thị với bộ phận xử lý.</p>
                  {active.resolutionNote && (
                    <p className="rounded-md bg-neutral-50 px-3 py-2 text-caption text-neutral-700">
                      Kết luận xử lý: {active.resolutionNote}{active.closedAt ? ` · Đóng lúc ${formatVietnamDateTime(active.closedAt)}` : ""}
                    </p>
                  )}
                </div>
                <div className={cardClass}>
                  <h2 className="text-heading-3 font-heading-3 text-default-font">Xác minh và xử lý</h2>
                  <p className="text-caption text-neutral-600">Chưa đủ cơ sở kết luận chỉ từ một báo cáo. Không tự khóa tài khoản khi xử lý báo cáo.</p>
                  {active.status !== "CLOSED" ? (
                    <>
                      <label className="flex w-full flex-col gap-2 text-body-bold text-default-font">
                        Ghi chú xử lý
                        <textarea
                          className="min-h-[80px] w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 outline-none focus-visible:border-brand-500 focus-visible:outline-2 focus-visible:outline-brand-100"
                          placeholder="Nhập căn cứ và kết luận xử lý"
                          maxLength={500}
                          value={note}
                          disabled={busy}
                          onChange={(event) => setNote(event.target.value)}
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {active.status === "PENDING" && (
                          <button type="button" disabled={busy} className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50" onClick={() => void updateStatus(active, "UNDER_VERIFICATION")}>
                            {busy ? "Đang xử lý..." : "Chuyển sang xác minh"}
                          </button>
                        )}
                        <button type="button" disabled={busy} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50" onClick={() => void updateStatus(active, "CLOSED")}>
                          {busy ? "Đang xử lý..." : "Đóng báo cáo"}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-caption text-neutral-600">Báo cáo đã đóng. Không thể thay đổi trạng thái.</p>
                  )}
                  <p className="text-caption text-neutral-600">Cần khóa hoặc mở lại tài khoản? Thực hiện tại trang Người chơi và ghi rõ lý do.</p>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </AdminLayout>
  );
}
