import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { adminStatusLabel, getAdminTeams, setAdminTeamVisibility, type AdminTeam } from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, FilterButton, inputClass, smallInputClass } from "./AdminUi";

type StatusFilter = "ALL" | "DRAFT" | "OPEN" | "PENDING_SETTLEMENT" | "CONFIRMED" | "CANCELLED";

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "Tất cả" },
  { value: "OPEN", label: "Đang mở" },
  { value: "PENDING_SETTLEMENT", label: "Chờ thanh toán" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "CANCELLED", label: "Đã hủy" },
  { value: "DRAFT", label: "Bản nháp" },
];

export default function AdminTeams() {
  const [searchParams] = useSearchParams();
  const focusedId = searchParams.get("matchId");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [teams, setTeams] = useState<AdminTeam[]>([]);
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
    getAdminTeams({ status, search }, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setTeams(list);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setTeams([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải danh sách đội.");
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

  async function changeVisibility(team: AdminTeam, action: "HIDE" | "RESTORE") {
    const note = notes[team.id]?.trim() ?? "";
    if (!note) {
      setError("Vui lòng nhập lý do xử lý.");
      return;
    }
    setBusyId(team.id);
    setError("");
    setNotice("");
    try {
      await setAdminTeamVisibility(team.id, action, note);
      setNotes((current) => ({ ...current, [team.id]: "" }));
      setNotice(`Đã ${action === "HIDE" ? "ẩn đội khỏi công khai" : "mở lại hiển thị đội"}.`);
      setReloadKey((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể xử lý đội.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminLayout title="Quản lý đội" description="Theo dõi đội đang mở và ẩn hoặc mở lại hiển thị công khai. Ẩn đội không hủy lượt đặt hay hoàn tiền.">
      <form className="flex w-full flex-wrap gap-3" onSubmit={submitSearch}>
        <input
          className={`${inputClass} min-w-[240px] grow`}
          type="search"
          placeholder="Tìm theo tên đội, sân, đội trưởng hoặc mã"
          value={searchText}
          maxLength={100}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700">Tìm</button>
      </form>
      <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Lọc trạng thái đội">
        {FILTERS.map((filter) => (
          <FilterButton key={filter.value} active={status === filter.value} onClick={() => { setStatus(filter.value); setNotice(""); setError(""); }}>
            {filter.label}
          </FilterButton>
        ))}
      </div>
      <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải danh sách đội...</AdminLoading>
      ) : teams.length === 0 ? (
        error ? null : <AdminEmpty>Không tìm thấy đội phù hợp.</AdminEmpty>
      ) : (
        <div className="flex w-full flex-col gap-4">
          {teams.map((team) => {
            const hidden = Boolean(team.hiddenAt);
            const focused = focusedId === team.id;
            return (
              <article key={team.id} className={`flex w-full flex-col gap-4 rounded-2xl border bg-white p-5 shadow-sm ${focused ? "border-brand-600 ring-2 ring-brand-100" : "border-neutral-border"}`}>
                <div className="flex w-full flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-heading-3 font-heading-3 text-default-font">{team.venueName} · {team.courtName}</h2>
                    <p className="text-body text-neutral-700">Đội trưởng: {team.hostName || team.hostEmail} · {team.participantCount}/{team.maxPlayers} người</p>
                    <p className="text-caption text-neutral-600">Mã đội: {team.id} · Bắt đầu {formatVietnamDateTime(team.startsAt)} · Tạo {formatVietnamDateTime(team.createdAt)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-brand-50 px-2 py-1 text-caption-bold text-brand-700">{adminStatusLabel(team.status)}</span>
                    <span className={`rounded-md px-2 py-1 text-caption-bold ${hidden ? "bg-error-50 text-error-700" : "bg-success-50 text-success-800"}`}>
                      {hidden ? "Đã ẩn khỏi công khai" : "Đang hiển thị công khai"}
                    </span>
                  </div>
                </div>
                {hidden && team.hiddenReason && (
                  <p className="rounded-md border border-error-300 bg-error-50 px-3 py-2 text-caption text-error-800">Lý do ẩn: {team.hiddenReason}</p>
                )}
                <p className="text-caption text-neutral-600">Ẩn khỏi công khai không hủy đội và không tự hoàn tiền. Thành viên vẫn được truy cập thông tin đội đã tham gia.</p>
                <div className="flex w-full flex-col gap-2 border-t border-neutral-100 pt-3">
                  <input
                    className={smallInputClass}
                    placeholder={hidden ? "Lý do mở lại hiển thị" : "Lý do ẩn đội khỏi công khai"}
                    maxLength={500}
                    value={notes[team.id] ?? ""}
                    disabled={busyId === team.id}
                    onChange={(event) => setNotes((current) => ({ ...current, [team.id]: event.target.value }))}
                  />
                  <div className="flex flex-wrap gap-2">
                    {!hidden && (
                      <button type="button" disabled={!!busyId} className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50" onClick={() => void changeVisibility(team, "HIDE")}>
                        {busyId === team.id ? "Đang xử lý..." : "Ẩn đội khỏi công khai"}
                      </button>
                    )}
                    {hidden && (
                      <button type="button" disabled={!!busyId} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50" onClick={() => void changeVisibility(team, "RESTORE")}>
                        {busyId === team.id ? "Đang xử lý..." : "Mở lại hiển thị"}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
