import { useEffect, useState, type FormEvent } from "react";
import { getAdminAuditLogs, type AdminAuditLogEntry } from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, FilterButton, inputClass, smallInputClass } from "./AdminUi";

export default function AdminAuditLog() {
  const [searchText, setSearchText] = useState("");
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [filters, setFilters] = useState({ search: "", entityType: "", action: "" });
  const [logs, setLogs] = useState<AdminAuditLogEntry[]>([]);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${filters.search}:${filters.entityType}:${filters.action}:${reload}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getAdminAuditLogs(filters, controller.signal)
      .then((list) => { if (!controller.signal.aborted) { setLogs(list); setError(""); } })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải nhật ký quản trị.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(requestKey); });
    return () => controller.abort();
  }, [filters, reload, requestKey]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setFilters({ search: searchText.trim(), entityType: entityType.trim(), action: action.trim() });
  }

  return (
    <AdminLayout title="Nhật ký quản trị" description="Lịch sử thao tác của quản trị viên trên người chơi, đội, sân, hồ sơ đối tác, bảng kê và cài đặt hệ thống.">
      <form className="flex w-full flex-wrap items-center gap-2.5 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm" onSubmit={submit}>
        <input
          className={`${inputClass} min-w-[220px] grow`}
          type="search"
          maxLength={100}
          placeholder="Tìm theo mã đối tượng, hành động, ghi chú hoặc email quản trị"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <input className={`${smallInputClass} w-44`} maxLength={40} placeholder="Loại đối tượng (venue...)" value={entityType} onChange={(event) => setEntityType(event.target.value)} />
        <input className={`${smallInputClass} w-56`} maxLength={60} placeholder="Hành động (VENUE_APPROVED...)" value={action} onChange={(event) => setAction(event.target.value)} />
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700">Lọc</button>
        <FilterButton active={Object.values(filters).every((value) => !value)} onClick={() => { setSearchText(""); setEntityType(""); setAction(""); setFilters({ search: "", entityType: "", action: "" }); }}>
          Xóa lọc
        </FilterButton>
      </form>

      <AdminFeedback error={error} onRetry={() => { setError(""); setReload((key) => key + 1); }} />

      {loading ? (
        <AdminLoading>Đang tải nhật ký quản trị...</AdminLoading>
      ) : logs.length === 0 ? (
        error ? null : <AdminEmpty>Không có bản ghi nhật ký phù hợp.</AdminEmpty>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
          {logs.map((log) => (
            <article key={log.id} className="flex w-full flex-col gap-1.5 border-b border-neutral-100 px-5 py-4 last:border-b-0">
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-brand-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-brand-700">{log.action}</span>
                <span className="text-[11px] text-neutral-400">{formatVietnamDateTime(log.createdAt)}</span>
              </div>
              <span className="text-xs text-neutral-600">
                <span className="font-semibold text-neutral-800">{log.actorName || log.actorEmail || "Hệ thống"}</span> · {log.entityType} · <span className="font-mono">{log.entityId}</span>
              </span>
              {log.note && <span className="mt-1 rounded-lg bg-neutral-50 px-3 py-2 text-sm text-neutral-700">Ghi chú: {log.note}</span>}
            </article>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
