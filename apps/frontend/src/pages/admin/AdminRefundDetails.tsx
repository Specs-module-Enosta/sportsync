import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  adminStatusLabel,
  getAdminRefundDetails,
  reconcileAdminRefund,
  type AdminRefundDetail,
  type AdminRefundRow,
} from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import { formatVnd } from "@/lib/courts-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, cardClass, smallInputClass } from "./AdminUi";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default function AdminRefundDetails() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const matchId = searchParams.get("matchId") ?? "";
  const validMatchId = UUID_PATTERN.test(matchId);
  const [data, setData] = useState<AdminRefundDetail | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${matchId}:${reloadKey}`;
  const loading = validMatchId && loadedKey !== requestKey;

  useEffect(() => {
    if (!validMatchId) return;
    const controller = new AbortController();
    getAdminRefundDetails(matchId, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setData(null);
        setError(cause instanceof Error ? cause.message : "Không thể tải chi tiết hoàn tiền.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(requestKey); });
    return () => controller.abort();
  }, [matchId, validMatchId, reloadKey, requestKey]);

  async function reconcile(refund: AdminRefundRow, action: "REQUEST" | "RESOLVE") {
    const note = notes[refund.id]?.trim() ?? "";
    if (!note) {
      setError("Vui lòng nhập ghi chú xử lý.");
      return;
    }
    setBusyId(refund.id);
    setError("");
    setNotice("");
    try {
      await reconcileAdminRefund(refund.id, action, note);
      setNotes((current) => ({ ...current, [refund.id]: "" }));
      setNotice(action === "REQUEST" ? "Đã gửi yêu cầu đối soát. Không tạo lệnh hoàn mới." : "Đã xác nhận hoàn tất đối soát.");
      setReloadKey((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể xử lý đối soát.");
    } finally {
      setBusyId("");
    }
  }

  const completedRefunds = data?.refunds.filter((item) => item.status === "COMPLETED") ?? [];
  const unresolvedRefunds = data?.refunds.filter((item) => item.status !== "COMPLETED" || item.reconciliationStatus === "REQUESTED") ?? [];
  const paidTotal = data?.payments.filter((item) => item.status === "PAID" || item.status === "REFUNDED").reduce((sum, item) => sum + item.amount, 0) ?? 0;
  const refundedTotal = completedRefunds.reduce((sum, item) => sum + item.amount, 0);

  return (
    <AdminLayout
      title="Chi tiết hoàn tiền"
      description="Hồ sơ hoàn tiền theo từng trận, người nhận và nhật ký xử lý."
      actions={(
        <button type="button" className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50" onClick={() => navigate("/quan-tri/giao-dich-hoan-tien")}>
          Về danh sách giao dịch
        </button>
      )}
    >
      {!validMatchId ? (
        <AdminEmpty>Thiếu hoặc sai mã trận. Hãy mở hồ sơ từ trang Giao dịch &amp; hoàn tiền.</AdminEmpty>
      ) : (
        <>
          <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
          {loading ? (
            <AdminLoading>Đang tải chi tiết hoàn tiền...</AdminLoading>
          ) : !data ? (
            error ? null : <AdminEmpty>Không tìm thấy hồ sơ hoàn tiền.</AdminEmpty>
          ) : (
            <>
              <section className={`w-full rounded-2xl border p-5 shadow-sm ${unresolvedRefunds.length ? "border-warning-100 bg-warning-50" : "border-success-300 bg-success-50"}`}>
                <h2 className={`text-heading-3 font-heading-3 ${unresolvedRefunds.length ? "text-warning-800" : "text-success-800"}`}>
                  {unresolvedRefunds.length ? `Hoàn tiền chưa hoàn tất · ${completedRefunds.length}/${data.refunds.length} giao dịch` : `Hoàn tiền đã hoàn tất · ${completedRefunds.length}/${data.refunds.length} giao dịch`}
                </h2>
                <p className={`mt-2 text-body ${unresolvedRefunds.length ? "text-warning-800" : "text-success-800"}`}>
                  Đã hoàn {formatVnd(refundedTotal)} / {formatVnd(paidTotal)}. {unresolvedRefunds.length ? `Còn ${unresolvedRefunds.length} giao dịch cần đối soát.` : "Không còn giao dịch cần đối soát."}
                </p>
              </section>

              <div className="grid w-full grid-cols-[minmax(0,1fr)_320px] gap-5 mobile:grid-cols-1">
                <section className="flex min-w-0 flex-col gap-4">
                  <div className={cardClass}>
                    <h2 className="text-heading-3 font-heading-3 text-default-font">{data.match.venueName}</h2>
                    <p className="text-body text-neutral-700">{data.match.venueAddress} · {data.match.venueAreaName}, {data.match.venueCity}</p>
                    <p className="text-body text-neutral-700">Sân: {data.match.courtName} · {formatVietnamDateTime(data.match.startsAt)} – {formatVietnamDateTime(data.match.endsAt)}</p>
                    <p className="text-body text-neutral-700">Đội trưởng: {data.match.hostName || data.match.hostEmail} · Trạng thái trận: {adminStatusLabel(data.match.status)}</p>
                    {data.match.cancelReason && <p className="text-caption text-neutral-600">Lý do hủy: {data.match.cancelReason}</p>}
                  </div>

                  <div className={cardClass}>
                    <h2 className="text-heading-3 font-heading-3 text-default-font">Chi tiết theo người nhận</h2>
                    {data.refunds.length === 0 ? (
                      <p className="text-body text-neutral-600">Trận này chưa có bản ghi hoàn tiền.</p>
                    ) : data.refunds.map((refund) => (
                      <div key={refund.id} className="flex w-full flex-col gap-2 border-b border-neutral-100 py-3 last:border-b-0">
                        <div className="flex w-full flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-body-bold text-default-font">{refund.userName || refund.userEmail}</span>
                            <span className="text-caption text-neutral-600">{refund.userEmail} · {adminStatusLabel(refund.paymentKind)} · Đơn {refund.orderCode}</span>
                            <span className="text-caption text-neutral-600">Lý do: {refund.reason} · {formatVietnamDateTime(refund.createdAt)}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-body-bold text-default-font">{formatVnd(refund.amount)}</span>
                            <span className={`rounded-md px-2 py-0.5 text-caption-bold ${refund.status === "COMPLETED" ? "bg-success-50 text-success-800" : "bg-error-50 text-error-700"}`}>
                              {adminStatusLabel(refund.status)}
                            </span>
                            <span className={`rounded-md px-2 py-0.5 text-caption-bold ${refund.reconciliationStatus === "REQUESTED" ? "bg-warning-50 text-warning-800" : refund.reconciliationStatus === "RESOLVED" ? "bg-success-50 text-success-800" : "bg-neutral-100 text-neutral-700"}`}>
                              {adminStatusLabel(refund.reconciliationStatus)}
                            </span>
                          </div>
                        </div>
                        {refund.reconciliationNote && (
                          <p className="text-caption text-neutral-700">
                            Ghi chú đối soát: {refund.reconciliationNote}
                            {refund.reconciliationRequestedAt ? ` · Yêu cầu lúc ${formatVietnamDateTime(refund.reconciliationRequestedAt)}` : ""}
                            {refund.reconciliationResolvedAt ? ` · Hoàn tất lúc ${formatVietnamDateTime(refund.reconciliationResolvedAt)}` : ""}
                          </p>
                        )}
                        {refund.reconciliationStatus !== "RESOLVED" && (
                          <div className="flex w-full flex-col gap-2 rounded-md bg-neutral-50 p-3">
                            <input
                              className={smallInputClass}
                              placeholder="Ghi chú / lý do xử lý đối soát"
                              maxLength={500}
                              value={notes[refund.id] ?? ""}
                              disabled={busyId === refund.id}
                              onChange={(event) => setNotes((current) => ({ ...current, [refund.id]: event.target.value }))}
                            />
                            <div className="flex flex-wrap gap-2">
                              {refund.reconciliationStatus === "NONE" && (
                                <button type="button" disabled={!!busyId} className="rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50" onClick={() => void reconcile(refund, "REQUEST")}>
                                  {busyId === refund.id ? "Đang xử lý..." : "Yêu cầu đối soát"}
                                </button>
                              )}
                              {refund.reconciliationStatus === "REQUESTED" && (
                                <button type="button" disabled={!!busyId} className="rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50" onClick={() => void reconcile(refund, "RESOLVE")}>
                                  {busyId === refund.id ? "Đang xử lý..." : "Xác nhận đã đối soát"}
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className={cardClass}>
                    <h2 className="text-heading-3 font-heading-3 text-default-font">Thanh toán của trận</h2>
                    {data.payments.length === 0 ? (
                      <p className="text-body text-neutral-600">Chưa có giao dịch thanh toán.</p>
                    ) : data.payments.map((payment) => (
                      <div key={payment.id} className="flex w-full flex-wrap items-center justify-between gap-2 border-b border-neutral-100 py-2 last:border-b-0">
                        <div className="flex flex-col">
                          <span className="text-body-bold text-default-font">{payment.userName || payment.userEmail} · {adminStatusLabel(payment.kind)}</span>
                          <span className="text-caption text-neutral-600">{payment.userEmail} · Đơn {payment.orderCode} · {formatVietnamDateTime(payment.paidAt ?? payment.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-body-bold">{formatVnd(payment.amount)}</span>
                          <span className={`rounded-md px-2 py-0.5 text-caption-bold ${payment.status === "PAID" || payment.status === "REFUNDED" ? "bg-success-50 text-success-800" : "bg-neutral-100 text-neutral-700"}`}>
                            {adminStatusLabel(payment.status)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <aside className="flex min-w-0 flex-col gap-4">
                  <div className={cardClass}>
                    <h2 className="text-heading-3 font-heading-3 text-default-font">Nhật ký xử lý</h2>
                    {data.events.length === 0 ? (
                      <p className="text-caption text-neutral-600">Chưa có nhật ký xử lý.</p>
                    ) : data.events.map((event) => (
                      <p key={event.id} className="text-caption text-neutral-700">
                        {formatVietnamDateTime(event.createdAt)} · {event.actorName || event.actorEmail || "Hệ thống"} · {event.action}
                        {event.details ? ` · ${event.details}` : ""}
                      </p>
                    ))}
                    <p className="text-caption text-neutral-600">Không tạo lệnh hoàn mới khi giao dịch cũ chưa được đối soát, tránh hoàn tiền hai lần.</p>
                  </div>
                </aside>
              </div>
            </>
          )}
        </>
      )}
    </AdminLayout>
  );
}
