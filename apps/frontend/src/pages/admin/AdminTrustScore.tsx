import { useEffect, useState, type FormEvent } from "react";
import {
  adminStatusLabel,
  decideAdminAppeal,
  getAdminTrustScore,
  type AdminAppeal,
  type AdminTrustScore as AdminTrustScoreData,
} from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, cardClass, inputClass, smallInputClass } from "./AdminUi";

export default function AdminTrustScore() {
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<AdminTrustScoreData | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${search}:${reloadKey}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getAdminTrustScore(search, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setData(null);
        setError(cause instanceof Error ? cause.message : "Không thể tải dữ liệu điểm uy tín.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(requestKey); });
    return () => controller.abort();
  }, [search, reloadKey, requestKey]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    setError("");
    setSearch(searchText.trim());
  }

  async function decide(appeal: AdminAppeal, decision: "ACCEPT" | "REJECT") {
    const note = notes[appeal.id]?.trim() ?? "";
    if (!note) {
      setError("Vui lòng nhập lý do xử lý.");
      return;
    }
    setBusyId(appeal.id);
    setError("");
    setNotice("");
    try {
      await decideAdminAppeal(appeal.id, decision, note);
      setNotes((current) => ({ ...current, [appeal.id]: "" }));
      setNotice(decision === "ACCEPT" ? "Đã chấp nhận khiếu nại và ghi nhận điều chỉnh điểm theo sự kiện gốc." : "Đã giữ nguyên ghi nhận và lưu lý do.");
      setReloadKey((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể xử lý khiếu nại.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminLayout title="Điểm uy tín" description="Xem điểm người chơi, xử lý khiếu nại và đối chiếu lịch sử sự kiện. Không sửa điểm tùy ý.">
      <form className="flex w-full flex-wrap gap-3" onSubmit={submitSearch}>
        <input
          className={`${inputClass} min-w-[240px] grow`}
          type="search"
          placeholder="Tìm theo tên, email hoặc mã người chơi"
          value={searchText}
          maxLength={100}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700">Tìm</button>
      </form>
      <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải dữ liệu điểm uy tín...</AdminLoading>
      ) : !data ? (
        error ? null : <AdminEmpty>Chưa có dữ liệu điểm uy tín.</AdminEmpty>
      ) : (
        <>
          <section className="flex w-full flex-col gap-4">
            <h2 className="text-heading-3 font-heading-3 text-default-font">Khiếu nại chờ xử lý ({data.appeals.length})</h2>
            {data.appeals.length === 0 ? (
              <AdminEmpty>Không có khiếu nại nào đang chờ xử lý.</AdminEmpty>
            ) : data.appeals.map((appeal) => (
              <article key={appeal.id} className={cardClass}>
                <div className="flex w-full flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <h3 className="text-heading-3 font-heading-3 text-default-font">{appeal.userName || appeal.userEmail}</h3>
                    <p className="text-caption text-neutral-600">{appeal.userEmail} · Gửi {formatVietnamDateTime(appeal.createdAt)}</p>
                  </div>
                  <span className="rounded-md bg-warning-50 px-2 py-1 text-caption-bold text-warning-800">{adminStatusLabel(appeal.status)}</span>
                </div>
                <p className="text-body text-default-font">Lý do: {appeal.reason}</p>
                {appeal.evidence && <p className="text-body text-neutral-700">Bằng chứng: {appeal.evidence}</p>}
                <p className="text-caption text-neutral-600">Sự kiện gốc: {appeal.reputationEventId ?? "Không liên kết sự kiện cụ thể"}</p>
                <p className="text-caption text-neutral-600">Không sửa điểm tùy ý. Chấp nhận khiếu nại sẽ tạo sự kiện đảo ngược có kiểm toán; từ chối giữ nguyên ghi nhận.</p>
                <input
                  className={smallInputClass}
                  placeholder="Ghi chú / lý do xử lý"
                  maxLength={500}
                  value={notes[appeal.id] ?? ""}
                  disabled={busyId === appeal.id}
                  onChange={(event) => setNotes((current) => ({ ...current, [appeal.id]: event.target.value }))}
                />
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={!!busyId} className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50" onClick={() => void decide(appeal, "ACCEPT")}>
                    {busyId === appeal.id ? "Đang xử lý..." : "Chấp nhận khiếu nại"}
                  </button>
                  <button type="button" disabled={!!busyId} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50" onClick={() => void decide(appeal, "REJECT")}>
                    Giữ nguyên ghi nhận
                  </button>
                </div>
              </article>
            ))}
          </section>

          <section className="flex w-full flex-col gap-4">
            <h2 className="text-heading-3 font-heading-3 text-default-font">Điểm người chơi ({data.players.length})</h2>
            {data.players.length === 0 ? (
              <AdminEmpty>Không tìm thấy người chơi phù hợp.</AdminEmpty>
            ) : (
              <div className="flex w-full flex-col gap-2">
                {data.players.map((player) => (
                  <div key={player.id} className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
                    <div className="flex flex-col">
                      <span className="text-body-bold text-default-font">{player.displayName || player.email || player.id}</span>
                      <span className="text-caption text-neutral-600">{player.email || "Không cung cấp email"} · {adminStatusLabel(player.status)}</span>
                    </div>
                    <span className="rounded-md bg-brand-50 px-2 py-1 text-caption-bold text-brand-700">{player.reputationScore}/100</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="grid w-full grid-cols-2 gap-4 mobile:grid-cols-1">
            <div className={cardClass}>
              <h2 className="text-heading-3 font-heading-3 text-default-font">Sự kiện gần đây</h2>
              {data.events.length === 0 ? (
                <p className="text-body text-neutral-600">Chưa có sự kiện điểm uy tín.</p>
              ) : data.events.map((event) => (
                <div key={event.id} className="flex w-full flex-col gap-0.5 border-b border-neutral-100 pb-2 last:border-b-0">
                  <span className="text-body-bold text-default-font">{event.userName || event.userEmail} · {event.scoreBefore} → {event.scoreAfter} ({event.scoreDelta >= 0 ? "+" : ""}{event.scoreDelta})</span>
                  <span className="text-caption text-neutral-700">{event.reason} · {adminStatusLabel(event.eventType)} · {formatVietnamDateTime(event.createdAt)}</span>
                </div>
              ))}
            </div>
            <div className={cardClass}>
              <h2 className="text-heading-3 font-heading-3 text-default-font">Lịch sử xem xét</h2>
              {data.history.length === 0 ? (
                <p className="text-body text-neutral-600">Chưa có lịch sử xem xét.</p>
              ) : data.history.map((appeal) => (
                <div key={appeal.id} className="flex w-full flex-col gap-0.5 border-b border-neutral-100 pb-2 last:border-b-0">
                  <span className="text-body-bold text-default-font">{appeal.userName || appeal.userEmail} · {adminStatusLabel(appeal.status)}</span>
                  <span className="text-caption text-neutral-700">{appeal.decisionNote || "Không có ghi chú"}{appeal.decidedAt ? ` · ${formatVietnamDateTime(appeal.decidedAt)}` : ""}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </AdminLayout>
  );
}
