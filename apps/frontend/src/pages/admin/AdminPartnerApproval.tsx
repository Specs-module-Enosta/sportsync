import { useEffect, useState } from "react";
import { decideAdminVenue, getPendingAdminVenues, type AdminVenue } from "@/lib/courts-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, inputClass } from "./AdminUi";

function formatDate(value?: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(value));
}

export default function AdminPartnerApproval() {
  const [venues, setVenues] = useState<AdminVenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [savingId, setSavingId] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getPendingAdminVenues(controller.signal)
      .then((list) => { if (!controller.signal.aborted) { setVenues(list); setError(""); } })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Không thể tải hồ sơ.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reloadKey]);

  async function decide(venue: AdminVenue, decision: "APPROVED" | "REJECTED") {
    const reason = reasons[venue.id]?.trim();
    if (decision === "REJECTED" && !reason) {
      setError("Vui lòng nhập lý do từ chối hồ sơ.");
      return;
    }
    setError("");
    setNotice("");
    setSavingId(venue.id);
    try {
      await decideAdminVenue(venue.id, decision, reason);
      setNotice(`Đã ${decision === "APPROVED" ? "duyệt" : "từ chối"} cụm sân "${venue.name}".`);
      setVenues((current) => current.filter((item) => item.id !== venue.id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể xử lý hồ sơ.");
    } finally {
      setSavingId("");
    }
  }

  return (
    <AdminLayout
      title="Duyệt hồ sơ đối tác"
      description="Kiểm tra cụm sân đăng ký trước khi cho phép hoạt động. Lý do từ chối và người duyệt được lưu trong nhật ký."
    >
      <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setLoading(true); setReloadKey((key) => key + 1); }} />

      {loading ? (
        <AdminLoading>Đang tải hồ sơ...</AdminLoading>
      ) : venues.length === 0 ? (
        <AdminEmpty>Không có cụm sân nào chờ duyệt.</AdminEmpty>
      ) : (
        <div className="flex w-full flex-col gap-4">
          {venues.map((venue) => (
            <article key={venue.id} className="flex w-full flex-col gap-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex rounded-full bg-warning-50 px-2.5 py-1 text-[11px] font-semibold text-warning-800">
                    Chờ duyệt{venue.createdAt ? ` · ${formatDate(venue.createdAt)}` : ""}
                  </span>
                  <h2 className="mt-2 text-lg font-bold text-neutral-900">{venue.name}</h2>
                  <p className="mt-1 text-sm text-neutral-600">{venue.address} · {venue.areaName}, {venue.city}</p>
                </div>
                <div className="rounded-xl bg-neutral-50 px-3.5 py-2.5 text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Tài khoản đăng ký</p>
                  <p className="mt-0.5 text-sm font-medium text-neutral-800">{venue.ownerEmail || "Không cung cấp email"}</p>
                </div>
              </div>

              <div className="rounded-xl border border-warning-100 bg-warning-50 px-4 py-3 text-xs leading-relaxed text-warning-800">
                Chỉ xác nhận sau khi đã kiểm tra thực tế địa điểm và quyền khai thác. Hệ thống lưu lý do từ chối và người duyệt; giấy tờ xác minh vẫn chưa được lưu.
              </div>

              <label className="flex w-full flex-col gap-1.5 text-xs font-semibold text-neutral-700">
                Ghi chú duyệt / lý do từ chối <span className="font-normal text-neutral-400">(bắt buộc khi từ chối)</span>
                <input
                  className={inputClass}
                  value={reasons[venue.id] ?? ""}
                  maxLength={500}
                  placeholder="Nhập ghi chú kiểm tra hoặc lý do từ chối"
                  onChange={(event) => setReasons((current) => ({ ...current, [venue.id]: event.target.value }))}
                />
              </label>

              <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-100 pt-4">
                <button
                  type="button"
                  disabled={!!savingId}
                  className="rounded-lg border border-error-200 bg-white px-4 py-2.5 text-xs font-semibold text-error-700 transition-colors hover:bg-error-50 disabled:opacity-50"
                  onClick={() => void decide(venue, "REJECTED")}
                >
                  Từ chối hồ sơ
                </button>
                <button
                  type="button"
                  disabled={!!savingId}
                  className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
                  onClick={() => void decide(venue, "APPROVED")}
                >
                  {savingId === venue.id ? "Đang xử lý..." : "Phê duyệt cụm sân"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
