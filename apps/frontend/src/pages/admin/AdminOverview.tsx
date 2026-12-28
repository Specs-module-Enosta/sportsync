import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminStatusLabel, getAdminOverview, type AdminOverview as AdminOverviewData } from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import { formatVnd } from "@/lib/courts-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading } from "./AdminUi";

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export default function AdminOverview() {
  const navigate = useNavigate();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const loading = loadedKey !== reloadKey;

  useEffect(() => {
    const controller = new AbortController();
    getAdminOverview(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : "Không thể tải tổng quan.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(reloadKey); });
    return () => controller.abort();
  }, [reloadKey]);

  const stats = data?.stats;

  return (
    <AdminLayout title="Tổng quan hệ thống" description="Theo dõi hoạt động SportSync tại Đà Nẵng theo dữ liệu thật.">
      <AdminFeedback error={error} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải tổng quan...</AdminLoading>
      ) : !data || !stats ? (
        error ? null : <AdminEmpty>Chưa có dữ liệu tổng quan.</AdminEmpty>
      ) : (
        <>
          <section className="flex w-full flex-col gap-4" aria-labelledby="overview-metrics-title">
            <div className="flex items-center justify-between gap-3">
              <h2 id="overview-metrics-title" className="text-sm font-bold uppercase tracking-[0.12em] text-neutral-500">Chỉ số hôm nay</h2>
            </div>

            <div className="grid w-full grid-cols-12 gap-4">
              <div className="col-span-3 flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm mobile:col-span-12">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-500">Người chơi hoạt động</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">ND</span>
                </div>
                <div>
                  <p className="text-4xl font-bold tracking-tight text-neutral-900">{stats.activePlayers}</p>
                  <button type="button" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800" onClick={() => navigate("/quan-tri/nguoi-choi")}>
                    Quản lý người chơi <ArrowIcon />
                  </button>
                </div>
              </div>

              <div className="col-span-3 flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm mobile:col-span-12">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-500">Đội đang mở</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-50 text-xs font-bold text-accent-700">Đ</span>
                </div>
                <div>
                  <p className="text-4xl font-bold tracking-tight text-neutral-900">{stats.openMatches}</p>
                  <button type="button" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800" onClick={() => navigate("/quan-tri/doi")}>
                    Quản lý đội <ArrowIcon />
                  </button>
                </div>
              </div>

              <div className="col-span-6 flex flex-col justify-between gap-4 rounded-2xl bg-neutral-900 p-5 text-white shadow-sm mobile:col-span-12">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs font-semibold text-neutral-400">Giao dịch thanh toán hôm nay</span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-neutral-200">{stats.todayPaymentsCount} giao dịch</span>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <p className="text-4xl font-bold tracking-tight">{formatVnd(stats.todayPaymentsAmount)}</p>
                  <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-300 hover:text-brand-200" onClick={() => navigate("/quan-tri/giao-dich-hoan-tien")}>
                    Xem giao dịch <ArrowIcon />
                  </button>
                </div>
              </div>

              <button type="button" onClick={() => navigate("/quan-tri/bao-cao-vi-pham")} className="col-span-3 flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-warning-500 mobile:col-span-6 mobile:p-4">
                <span className="flex items-center justify-between gap-2 text-xs font-semibold text-neutral-500">Báo cáo chờ xử lý <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning-50 text-xs font-bold text-warning-700">!</span></span>
                <span className="text-3xl font-bold tracking-tight text-neutral-900">{stats.pendingReports}</span>
                <span className="text-xs font-semibold text-brand-700">Xử lý báo cáo →</span>
              </button>

              <button type="button" onClick={() => navigate("/quan-tri/duyet-doi-tac")} className="col-span-3 flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-brand-400 mobile:col-span-6 mobile:p-4">
                <span className="flex items-center justify-between gap-2 text-xs font-semibold text-neutral-500">Hồ sơ đối tác chờ duyệt <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">HS</span></span>
                <span className="text-3xl font-bold tracking-tight text-neutral-900">{stats.pendingVenues}</span>
                <span className="text-xs font-semibold text-brand-700">Duyệt hồ sơ →</span>
              </button>

              <button type="button" onClick={() => navigate("/quan-tri/doi-soat-doanh-thu")} className="col-span-3 flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-error-300 mobile:col-span-6 mobile:p-4">
                <span className="flex items-center justify-between gap-2 text-xs font-semibold text-neutral-500">Bảng kê sai lệch <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-error-50 text-xs font-bold text-error-700">ĐS</span></span>
                <span className="text-3xl font-bold tracking-tight text-neutral-900">{stats.disputedStatements}</span>
                <span className="text-xs font-semibold text-brand-700">Đối soát doanh thu →</span>
              </button>

              <button type="button" onClick={() => navigate("/quan-tri/giao-dich-hoan-tien")} className="col-span-3 flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-error-300 mobile:col-span-6 mobile:p-4">
                <span className="flex items-center justify-between gap-2 text-xs font-semibold text-neutral-500">Hoàn tiền cần đối soát <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-100 text-xs font-bold text-neutral-700">HT</span></span>
                <span className="text-3xl font-bold tracking-tight text-neutral-900">{stats.pendingRefunds}</span>
                <span className="text-xs font-medium text-neutral-500">{formatVnd(stats.pendingRefundAmount)}</span>
              </button>
            </div>
          </section>

          <section className="flex w-full flex-col gap-4" aria-labelledby="overview-queues-title">
            <h2 id="overview-queues-title" className="text-sm font-bold uppercase tracking-[0.12em] text-neutral-500">Hàng đợi cần xử lý</h2>
            <div className="grid w-full grid-cols-3 gap-4 mobile:grid-cols-1">
              <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-5 py-4">
                  <h3 className="text-sm font-bold text-neutral-900">Hồ sơ đối tác chờ duyệt</h3>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">{data.alerts.pendingVenues.length}</span>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  {data.alerts.pendingVenues.length === 0 ? (
                    <p className="px-2 py-4 text-center text-xs text-neutral-500">Không có hồ sơ chờ duyệt.</p>
                  ) : data.alerts.pendingVenues.map((venue) => (
                    <button key={venue.id} type="button" className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-neutral-50" onClick={() => navigate("/quan-tri/duyet-doi-tac")}>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-neutral-900">{venue.name}</span>
                        <span className="mt-0.5 block text-xs text-neutral-500">{formatVietnamDateTime(venue.createdAt)}</span>
                      </span>
                      <span className="text-brand-700"><ArrowIcon /></span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-5 py-4">
                  <h3 className="text-sm font-bold text-neutral-900">Báo cáo cần xác minh</h3>
                  <span className="rounded-full bg-warning-50 px-2 py-0.5 text-xs font-bold text-warning-700">{data.alerts.pendingReports.length}</span>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  {data.alerts.pendingReports.length === 0 ? (
                    <p className="px-2 py-4 text-center text-xs text-neutral-500">Không có báo cáo chờ xử lý.</p>
                  ) : data.alerts.pendingReports.map((report) => (
                    <button key={report.id} type="button" className="flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-neutral-50" onClick={() => navigate("/quan-tri/bao-cao-vi-pham")}>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-neutral-900">{report.reportedName || report.reportedEmail}</span>
                        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-neutral-500">{report.description}</span>
                      </span>
                      <span className="mt-0.5 text-brand-700"><ArrowIcon /></span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-5 py-4">
                  <h3 className="text-sm font-bold text-neutral-900">Hoàn tiền cần đối soát</h3>
                  <span className="rounded-full bg-error-50 px-2 py-0.5 text-xs font-bold text-error-700">{data.alerts.pendingRefunds.length}</span>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  {data.alerts.pendingRefunds.length === 0 ? (
                    <p className="px-2 py-4 text-center text-xs text-neutral-500">Không có hoàn tiền cần đối soát.</p>
                  ) : data.alerts.pendingRefunds.map((refund) => (
                    <button key={refund.id} type="button" className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-error-50/60" onClick={() => navigate("/quan-tri/giao-dich-hoan-tien")}>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-error-700">{formatVnd(refund.amount)} · {refund.userName || refund.userEmail}</span>
                        <span className="mt-0.5 block text-xs text-neutral-500">{adminStatusLabel(refund.status)} · {adminStatusLabel(refund.reconciliationStatus)}</span>
                      </span>
                      <span className="text-error-600"><ArrowIcon /></span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="flex w-full flex-col gap-4" aria-labelledby="overview-matches-title">
            <div className="flex w-full items-center justify-between gap-3">
              <h2 id="overview-matches-title" className="text-sm font-bold uppercase tracking-[0.12em] text-neutral-500">Đội cần chú ý</h2>
              <button type="button" className="text-xs font-semibold text-brand-700 hover:text-brand-800" onClick={() => navigate("/quan-tri/doi")}>Xem tất cả →</button>
            </div>
            {data.attentionMatches.length === 0 ? (
              <AdminEmpty>Không có đội nào đang mở hoặc cần chú ý.</AdminEmpty>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                {data.attentionMatches.map((team) => (
                  <button key={team.id} type="button" className="flex w-full flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-5 py-3.5 text-left transition-colors last:border-b-0 hover:bg-neutral-50" onClick={() => navigate(`/quan-tri/doi?matchId=${encodeURIComponent(team.id)}`)}>
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="truncate text-sm font-semibold text-neutral-900">{team.venueName} · {team.courtName}</span>
                      <span className="text-xs text-neutral-500">Đội trưởng: {team.hostName || team.hostEmail} · {team.participantCount}/{team.maxPlayers} người · {formatVietnamDateTime(team.startsAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {team.hiddenAt && <span className="rounded-full bg-error-50 px-2.5 py-1 text-[11px] font-semibold text-error-700">Đã ẩn</span>}
                      <span className="rounded-full bg-warning-50 px-2.5 py-1 text-[11px] font-semibold text-warning-800">{adminStatusLabel(team.status)}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </AdminLayout>
  );
}
