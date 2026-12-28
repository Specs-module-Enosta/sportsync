"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { formatVietnamDateTime, formatVietnamTime, validUuid } from "@/lib/matches-api";
import {
  closeSos, createSos, getMySos, getPlayerTeams, sportBadgeVariant,
  type PlayerSosRequest, type PlayerTeam,
} from "@/lib/player-api";
import { moneyVnd, PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

const RADIUS_OPTIONS = [2, 5, 10] as const;

function PostSosMatch() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryMatchId = validUuid(searchParams.get("matchId")) ? searchParams.get("matchId") : null;
  const [teams, setTeams] = useState<PlayerTeam[]>([]);
  const [requests, setRequests] = useState<PlayerSosRequest[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(queryMatchId);
  const [neededPlayers, setNeededPlayers] = useState(1);
  const [radiusKm, setRadiusKm] = useState<2 | 5 | 10>(5);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getPlayerTeams("all", controller.signal), getMySos(controller.signal)])
      .then(([allTeams, sosList]) => {
        if (controller.signal.aborted) return;
        const eligible = allTeams.filter((team) =>
          team.isHost && team.status.toUpperCase() === "OPEN" &&
          Date.parse(team.startsAt) > Date.now() && Date.parse(team.cutoffAt) > Date.now());
        setTeams(eligible);
        setRequests(sosList);
        setSelectedId((current) => current ?? eligible[0]?.id ?? null);
        setError("");
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải thông tin SOS.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const selected = useMemo(() => teams.find((team) => team.id === selectedId) ?? null, [teams, selectedId]);
  const openRequests = requests.filter((item) => item.status.toUpperCase() === "OPEN");
  const hasOpenForSelected = openRequests.some((item) => item.matchRoomId === selectedId);
  const costPerPlayer = selected?.depositAmount ?? 0;

  async function submit() {
    if (!selected || busy) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await createSos({ matchRoomId: selected.id, neededPlayers, radiusKm });
      setNotice("Đã đăng tin tìm người gấp SOS cho đội này.");
      setRevision((value) => value + 1);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Không thể đăng tin SOS.");
    } finally {
      setBusy(false);
    }
  }

  async function close(requestId: string) {
    if (busy) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await closeSos(requestId);
      setNotice("Đã đóng tin SOS.");
      setRevision((value) => value + 1);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Không thể đóng tin SOS.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-default-background">
      <div className="flex w-full flex-col items-start gap-5 px-6 py-6">
        <div className="flex w-full items-start justify-between gap-4">
          <div className="flex flex-col items-start gap-1">
            <Badge variant="error">SOS</Badge>
            <span className="text-heading-2 font-heading-2 text-default-font">Đăng tìm người gấp SOS</span>
            <span className="text-body font-body text-subtext-color">Tìm người thay thế cho thành viên vắng đột xuất.</span>
          </div>
          <div
            className="flex h-8 w-8 flex-none cursor-pointer items-center justify-center rounded-md hover:bg-neutral-100"
            onClick={() => navigate("/nguoi-choi/quan-ly-doi")}
          >
            <svg className="text-heading-3 font-heading-3 text-subtext-color" width="1em" height="1em" viewBox="0 0 24 24">
              <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="currentColor" fillOpacity="1" />
            </svg>
          </div>
        </div>

        {error && <PlayerError message={error} onRetry={retry} />}
        {notice && <p role="status" className="w-full rounded-lg bg-success-50 px-4 py-2 text-body text-success-800">{notice}</p>}
        {actionError && <p role="alert" className="w-full rounded-lg bg-error-50 px-4 py-2 text-body text-error-700">{actionError}</p>}
        {loading && <PlayerLoading />}

        {!loading && !error && teams.length === 0 && (
          <PlayerEmpty>
            Bạn chưa có đội đang mở nào để đăng SOS.{" "}
            <span className="cursor-pointer font-semibold text-brand-700" onClick={() => navigate("/nguoi-choi/doi-cua-toi")}>Xem đội của tôi</span>
          </PlayerEmpty>
        )}

        {!loading && !error && teams.length > 0 && (
          <>
            {teams.length > 1 && (
              <div className="flex w-full flex-col items-start gap-2">
                <span className="text-caption-bold font-caption-bold text-default-font">Chọn đội cần người</span>
                <div className="flex w-full flex-wrap gap-2">
                  {teams.map((team) => (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setSelectedId(team.id)}
                      className={`rounded-full px-3 py-1 text-caption ${selectedId === team.id ? "bg-brand-600 font-caption-bold text-white" : "border border-solid border-neutral-border bg-white text-default-font"}`}
                    >
                      {team.sportName} · {formatVietnamDateTime(team.startsAt)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selected && (
              <>
                <div className="flex w-full flex-col items-start gap-2">
                  <span className="text-caption-bold font-caption-bold text-default-font">Đội cần người</span>
                  <div className="flex w-full items-center justify-between rounded-md border border-solid border-neutral-border px-3 py-2.5">
                    <div className="flex flex-col items-start">
                      <span className="text-body-bold font-body-bold text-default-font">
                        {selected.sportName} · {selected.venueName}
                      </span>
                      <span className="text-caption font-caption text-subtext-color">
                        {formatVietnamDateTime(selected.startsAt)} · {formatVietnamTime(selected.startsAt)} – {formatVietnamTime(selected.endsAt)} · {selected.venueName}, {selected.areaName}, {selected.city}
                      </span>
                    </div>
                    <span className="text-caption font-caption text-subtext-color">
                      {selected.activePlayers}/{selected.maxPlayers} người
                    </span>
                  </div>
                </div>

                <div className="grid w-full grid-cols-2 items-stretch gap-3">
                  <div className="flex flex-col items-start gap-2">
                    <span className="text-caption-bold font-caption-bold text-default-font">Số người cần</span>
                    <div className="flex w-full items-center justify-between rounded-md border border-solid border-neutral-border px-2 py-1.5">
                      <button
                        type="button"
                        aria-label="Giảm số người cần"
                        onClick={() => setNeededPlayers((value) => Math.max(1, value - 1))}
                        className="flex h-8 w-8 flex-none items-center justify-center rounded-sm bg-neutral-100"
                      >
                        <span className="text-body-bold font-body-bold text-default-font">−</span>
                      </button>
                      <span className="text-body-bold font-body-bold text-default-font">{neededPlayers}</span>
                      <button
                        type="button"
                        aria-label="Tăng số người cần"
                        onClick={() => setNeededPlayers((value) => Math.min(10, value + 1))}
                        className="flex h-8 w-8 flex-none items-center justify-center rounded-sm bg-neutral-100"
                      >
                        <span className="text-body-bold font-body-bold text-default-font">+</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-start gap-2">
                    <span className="text-caption-bold font-caption-bold text-default-font">Trình độ</span>
                    <div className="flex w-full items-center rounded-md border border-solid border-neutral-border bg-neutral-50 px-3 py-2.5">
                      <span className="text-body font-body text-default-font">Theo trình độ đội (mọi trình độ)</span>
                    </div>
                  </div>
                </div>

                <div className="flex w-full flex-col items-start gap-1">
                  <span className="text-caption-bold font-caption-bold text-default-font">Chi phí mỗi người</span>
                  <div className="flex w-full items-center rounded-md border border-solid border-neutral-border bg-neutral-50 px-3 py-2.5">
                    <span className="text-body-bold font-body-bold text-default-font">{moneyVnd(costPerPlayer)}</span>
                  </div>
                  <span className="text-caption font-caption text-subtext-color">
                    Theo quy tắc chia tiền của đội (tiền cọc), không chỉnh sửa tại đây.
                  </span>
                </div>

                <div className="flex w-full flex-col items-start gap-2">
                  <span className="text-caption-bold font-caption-bold text-default-font">Thông báo tới người chơi trong bán kính</span>
                  <div className="flex items-center gap-2">
                    {RADIUS_OPTIONS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setRadiusKm(item)}
                        className={`flex h-8 items-center rounded-sm px-3 ${radiusKm === item ? "border border-solid border-brand-600 bg-brand-50" : "border border-solid border-neutral-border"}`}
                      >
                        <span className={`text-caption-bold font-caption-bold ${radiusKm === item ? "text-brand-700" : "text-default-font"}`}>{item} km</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex w-full flex-col items-start gap-2">
                  <span className="text-caption-bold font-caption-bold text-default-font">Xem trước trên trang Tìm người gấp SOS</span>
                  <div className="flex w-full items-center gap-3 rounded-lg border border-solid border-error-100 bg-error-50 px-3 py-3">
                    <div className="flex h-12 w-12 flex-none items-start overflow-hidden rounded-md bg-white">
                      <div className="flex h-full w-full items-center justify-center text-body-bold text-brand-700">
                        {selected.sportName.slice(0, 2).toUpperCase()}
                      </div>
                    </div>
                    <div className="flex grow shrink-0 basis-0 flex-col items-start gap-0.5">
                      <div className="flex items-center gap-2">
                        <Badge variant="error">SOS</Badge>
                        <Badge variant={sportBadgeVariant(selected.sportCode)}>{selected.sportName}</Badge>
                      </div>
                      <span className="text-body-bold font-body-bold text-default-font">
                        {selected.sportName} · {selected.venueName} · cần {neededPlayers} người
                      </span>
                      <span className="text-caption font-caption text-subtext-color">
                        Mọi trình độ · {moneyVnd(costPerPlayer)}/người · trong {radiusKm} km
                      </span>
                    </div>
                  </div>
                </div>

                {hasOpenForSelected && (
                  <p className="w-full rounded-lg bg-warning-50 px-4 py-2 text-caption text-warning-800">
                    Đội này đang có tin SOS mở. Đóng tin cũ trước khi đăng tin mới.
                  </p>
                )}

                <div className="flex w-full flex-col items-stretch gap-2 border-t border-solid border-neutral-border pt-4">
                  <Button className="h-10 w-full flex-none" disabled={busy || hasOpenForSelected} onClick={() => void submit()}>
                    {busy ? "Đang xử lý…" : "Đăng tìm người gấp SOS"}
                  </Button>
                  <Button className="h-10 w-full flex-none" variant="secondary" onClick={() => navigate("/nguoi-choi/quan-ly-doi")}>
                    Hủy
                  </Button>
                </div>
              </>
            )}
          </>
        )}

        {!loading && !error && requests.length > 0 && (
          <section className="flex w-full flex-col items-start gap-3 border-t border-solid border-neutral-border pt-5">
            <span className="text-heading-3 font-heading-3 text-default-font">Tin SOS đã đăng</span>
            {requests.map((request) => (
              <div key={request.id} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-solid border-neutral-border px-4 py-3">
                <div className="flex flex-col items-start gap-0.5">
                  <span className="text-body-bold font-body-bold text-default-font">
                    {request.sportName} · {request.venueName}
                  </span>
                  <span className="text-caption font-caption text-subtext-color">
                    {formatVietnamDateTime(request.startsAt)} · cần {request.neededPlayers} người · trong {request.radiusKm} km · đăng {formatVietnamDateTime(request.createdAt)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={request.status.toUpperCase() === "OPEN" ? "success" : "neutral"}>
                    {request.status.toUpperCase() === "OPEN" ? "Đang mở" : "Đã đóng"}
                  </Badge>
                  {request.status.toUpperCase() === "OPEN" && (
                    <Button variant="secondary" size="small" disabled={busy} onClick={() => void close(request.id)}>
                      Đóng tin
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}

export default PostSosMatch;
