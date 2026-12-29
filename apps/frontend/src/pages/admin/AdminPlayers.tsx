import { useEffect, useState, type FormEvent } from "react";
import { adminStatusLabel, getAdminPlayers, setAdminPlayerStatus, type AdminPlayer } from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, FilterButton, inputClass, smallInputClass } from "./AdminUi";

type StatusFilter = "ALL" | "ACTIVE" | "LOCKED";

export default function AdminPlayers() {
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [players, setPlayers] = useState<AdminPlayer[]>([]);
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
    getAdminPlayers({ status, search }, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setPlayers(list);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setPlayers([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải danh sách người chơi.");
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

  async function changeStatus(player: AdminPlayer, action: "LOCK" | "UNLOCK") {
    const note = notes[player.id]?.trim() ?? "";
    if (!note) {
      setError("Vui lòng nhập lý do xử lý.");
      return;
    }
    setBusyId(player.id);
    setError("");
    setNotice("");
    try {
      await setAdminPlayerStatus(player.id, action, note);
      setNotes((current) => ({ ...current, [player.id]: "" }));
      setNotice(`Đã ${action === "LOCK" ? "tạm khóa" : "mở lại"} tài khoản ${player.displayName || player.email}.`);
      setReloadKey((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể xử lý tài khoản.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminLayout title="Người chơi" description="Tìm kiếm tài khoản người chơi và tạm khóa hoặc mở lại khi có căn cứ.">
      <form className="flex w-full flex-wrap gap-3" onSubmit={submitSearch}>
        <input
          className={`${inputClass} min-w-[240px] grow`}
          type="search"
          placeholder="Tìm theo tên, email, số điện thoại hoặc mã hồ sơ"
          value={searchText}
          maxLength={100}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700">Tìm</button>
      </form>
      <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Lọc trạng thái người chơi">
        <FilterButton active={status === "ALL"} onClick={() => { setStatus("ALL"); setNotice(""); setError(""); }}>Tất cả</FilterButton>
        <FilterButton active={status === "ACTIVE"} onClick={() => { setStatus("ACTIVE"); setNotice(""); setError(""); }}>Đang hoạt động</FilterButton>
        <FilterButton active={status === "LOCKED"} onClick={() => { setStatus("LOCKED"); setNotice(""); setError(""); }}>Tạm khóa</FilterButton>
      </div>
      <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải người chơi...</AdminLoading>
      ) : players.length === 0 ? (
        error ? null : <AdminEmpty>Không tìm thấy người chơi phù hợp.</AdminEmpty>
      ) : (
        <div className="flex w-full flex-col gap-4">
          {players.map((player) => {
            const active = player.status === "ACTIVE" || player.status === "Active";
            const locked = player.status === "LOCKED";
            return (
              <article key={player.id} className="flex w-full flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <div className="flex w-full flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-heading-3 font-heading-3 text-default-font">{player.displayName || "(Chưa đặt tên)"}</h2>
                    <p className="text-body text-neutral-700">{player.email || "Không cung cấp email"}{player.phone ? ` · ${player.phone}` : ""}</p>
                    <p className="text-caption text-neutral-600">Mã hồ sơ: {player.id} · Tham gia {formatVietnamDateTime(player.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-brand-50 px-2 py-1 text-caption-bold text-brand-700">Điểm uy tín: {player.reputationScore}/100</span>
                    <span className={`rounded-md px-2 py-1 text-caption-bold ${active ? "bg-success-50 text-success-800" : locked ? "bg-error-50 text-error-700" : "bg-neutral-100 text-neutral-700"}`}>
                      {adminStatusLabel(player.status)}
                    </span>
                  </div>
                </div>
                {(active || locked) && (
                  <div className="flex w-full flex-col gap-2 border-t border-neutral-100 pt-3">
                    <input
                      className={smallInputClass}
                      placeholder={locked ? "Lý do mở lại tài khoản" : "Lý do tạm khóa tài khoản"}
                      maxLength={500}
                      value={notes[player.id] ?? ""}
                      disabled={busyId === player.id}
                      onChange={(event) => setNotes((current) => ({ ...current, [player.id]: event.target.value }))}
                    />
                    <div className="flex flex-wrap gap-2">
                      {active && (
                        <button type="button" disabled={!!busyId} className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50" onClick={() => void changeStatus(player, "LOCK")}>
                          {busyId === player.id ? "Đang xử lý..." : "Tạm khóa tài khoản"}
                        </button>
                      )}
                      {locked && (
                        <button type="button" disabled={!!busyId} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50" onClick={() => void changeStatus(player, "UNLOCK")}>
                          {busyId === player.id ? "Đang xử lý..." : "Mở lại tài khoản"}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
