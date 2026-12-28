import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { formatVietnamDateTime } from "@/lib/matches-api";
import {
  getMyReputation,
  submitReputationAppeal,
  type MyReputation,
  type ReputationEventView,
} from "@/lib/player-community-api";

const statusLabel: Record<string, string> = {
  PENDING: "Chờ xử lý",
  ACCEPTED: "Đã chấp nhận",
  REJECTED: "Đã từ chối",
  PEER_REVIEW: "Đánh giá từ trận đấu",
};

export default function PlayerTrustScore() {
  const [data, setData] = useState<MyReputation | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const loading = loadedKey !== reload;
  const [activeEvent, setActiveEvent] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [evidence, setEvidence] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getMyReputation(controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setData(result); setError(""); } })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải điểm uy tín.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(reload); });
    return () => controller.abort();
  }, [reload]);

  async function appeal(event: ReputationEventView) {
    const reason = notes[event.id]?.trim() ?? "";
    if (reason.length < 10) {
      setError("Vui lòng nhập lý do khiếu nại tối thiểu 10 ký tự.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await submitReputationAppeal({
        reputationEventId: event.id,
        reason,
        evidence: evidence[event.id]?.trim() || undefined,
      });
      setNotice("Đã gửi khiếu nại. Quản trị viên sẽ xem xét và phản hồi trong lịch sử khiếu nại.");
      setActiveEvent("");
      setNotes((current) => ({ ...current, [event.id]: "" }));
      setEvidence((current) => ({ ...current, [event.id]: "" }));
      setReload((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể gửi khiếu nại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1024px] flex-1 flex-col gap-6 px-8 py-10 mobile:px-4 mobile:py-6">
        <div className="flex w-full flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-caption-bold text-brand-700">HỒ SƠ THỂ THAO</p>
            <h1 className="text-heading-1 font-heading-1 text-neutral-900">Điểm uy tín</h1>
            <p className="text-body text-neutral-600">Điểm uy tín thay đổi từ đánh giá sau trận và các sự kiện được ghi nhận. Bạn có thể khiếu nại một sự kiện.</p>
          </div>
          <Link to="/nguoi-choi/bao-cao-vi-pham" className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-body-bold text-neutral-800 hover:bg-neutral-50">
            Báo cáo vi phạm
          </Link>
        </div>

        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error-300 bg-error-50 p-4 text-body-bold text-error-800">
            <span>{error}</span>
            <button type="button" className="underline" onClick={() => { setError(""); setReload((key) => key + 1); }}>Thử lại</button>
          </div>
        )}
        {notice && <p role="status" className="rounded-lg border border-success-300 bg-success-50 p-4 text-body-bold text-success-800">{notice}</p>}
        {loading ? (
          <p className="rounded-xl border border-neutral-200 bg-white p-6 text-body text-neutral-600">Đang tải điểm uy tín...</p>
        ) : !data ? null : (
          <>
            <section className="rounded-3xl bg-neutral-950 px-7 py-7 text-white">
              <p className="text-body text-neutral-200">Điểm uy tín hiện tại</p>
              <h2 className="text-[56px] font-extrabold leading-[64px]">{data.user.reputationScore} / 100</h2>
              <p className="text-caption text-neutral-300">
                {data.user.reputationUpdatedAt ? `Cập nhật ${formatVietnamDateTime(data.user.reputationUpdatedAt)}` : "Chưa có cập nhật"}
              </p>
            </section>

            <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-5">
              <h2 className="text-heading-3 font-heading-3 text-neutral-900">Sự kiện điểm uy tín ({data.events.length})</h2>
              {data.events.length === 0 ? (
                <p className="text-body text-neutral-600">Chưa có sự kiện điểm uy tín.</p>
              ) : data.events.map((event) => (
                <article key={event.id} className="flex flex-col gap-2 border-b border-neutral-100 pb-3 last:border-b-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-body-bold text-neutral-900">{event.reason}</p>
                      <p className="text-caption text-neutral-600">
                        {statusLabel[event.eventType] ?? event.eventType} · {formatVietnamDateTime(event.createdAt)} · {event.scoreBefore} → {event.scoreAfter}
                      </p>
                    </div>
                    <span className={`text-body-bold ${event.scoreDelta >= 0 ? "text-success-700" : "text-error-700"}`}>
                      {event.scoreDelta >= 0 ? "+" : ""}{event.scoreDelta}
                    </span>
                  </div>
                  {event.canAppeal && activeEvent !== event.id && (
                    <div>
                      <button type="button" className="text-caption-bold text-brand-700 underline" onClick={() => { setActiveEvent(event.id); setError(""); }}>
                        Khiếu nại sự kiện này
                      </button>
                    </div>
                  )}
                  {event.canAppeal && activeEvent === event.id && (
                    <div className="flex flex-col gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                      <textarea
                        className="min-h-[80px] w-full rounded-md border border-neutral-300 px-3 py-2 text-body"
                        placeholder="Lý do khiếu nại (tối thiểu 10 ký tự)"
                        maxLength={1000}
                        value={notes[event.id] ?? ""}
                        onChange={(change) => setNotes((current) => ({ ...current, [event.id]: change.target.value }))}
                      />
                      <textarea
                        className="min-h-[60px] w-full rounded-md border border-neutral-300 px-3 py-2 text-body"
                        placeholder="Bằng chứng bổ sung (không bắt buộc)"
                        maxLength={2000}
                        value={evidence[event.id] ?? ""}
                        onChange={(change) => setEvidence((current) => ({ ...current, [event.id]: change.target.value }))}
                      />
                      <div className="flex gap-2">
                        <button type="button" disabled={busy} className="rounded-md bg-brand-600 px-4 py-2 text-caption-bold text-white disabled:opacity-50" onClick={() => void appeal(event)}>
                          {busy ? "Đang gửi..." : "Gửi khiếu nại"}
                        </button>
                        <button type="button" disabled={busy} className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-caption-bold text-neutral-700" onClick={() => setActiveEvent("")}>
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </section>

            <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-5">
              <h2 className="text-heading-3 font-heading-3 text-neutral-900">Lịch sử khiếu nại ({data.appeals.length})</h2>
              {data.appeals.length === 0 ? (
                <p className="text-body text-neutral-600">Bạn chưa gửi khiếu nại nào.</p>
              ) : data.appeals.map((item) => (
                <article key={item.id} className="flex flex-col gap-1 border-b border-neutral-100 pb-3 last:border-b-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-body-bold text-neutral-900">{item.reason}</span>
                    <span className="rounded-md bg-neutral-100 px-2 py-1 text-caption-bold text-neutral-700">{statusLabel[item.status] ?? item.status}</span>
                  </div>
                  {item.evidence && <p className="text-caption text-neutral-700">Bằng chứng: {item.evidence}</p>}
                  {item.decisionNote && <p className="text-caption text-neutral-700">Phản hồi: {item.decisionNote}</p>}
                  <p className="text-caption text-neutral-500">Gửi {formatVietnamDateTime(item.createdAt)}</p>
                </article>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
