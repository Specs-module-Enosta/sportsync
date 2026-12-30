"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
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
  const [postingFee, setPostingFee] = useState<number | null>(null);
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
      .then(([allTeams, sosData]) => {
        if (controller.signal.aborted) return;
        const eligible = allTeams.filter((team) =>
          team.isHost && team.status.toUpperCase() === "OPEN" &&
          team.activePlayers < team.maxPlayers &&
          Date.parse(team.startsAt) > Date.now() && Date.parse(team.cutoffAt) > Date.now());
        setTeams(eligible);
        setRequests(sosData.requests);
        setPostingFee(sosData.postingFee);
        setSelectedId((current) => eligible.some((team) => team.id === current) ? current : eligible[0]?.id ?? null);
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
  const availablePlaces = selected ? selected.maxPlayers - selected.activePlayers : 0;

  async function submit() {
    if (!selected || postingFee === null || busy || hasOpenForSelected || neededPlayers > availablePlaces) return;
    const confirmation = postingFee === 0
      ? "Đăng tin SOS miễn phí cho đội này?"
      : `Đăng tin SOS cho đội này và trừ ${moneyVnd(postingFee)} từ ví SportSync? Phí không được hoàn khi đóng tin.`;
    if (!window.confirm(confirmation)) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      const result = await createSos({ matchRoomId: selected.id, neededPlayers, radiusKm, expectedFee: postingFee });
      window.dispatchEvent(new Event("wallet:updated"));
      setNotice(result.sos.feeCharged > 0
        ? `Đã đăng tin SOS. Ví SportSync đã trừ ${moneyVnd(result.sos.feeCharged)} phí đăng tin.`
        : "Đã đăng tin SOS miễn phí.");
      setRevision((value) => value + 1);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Không thể đăng tin SOS.";
      if (message === "SOS posting fee has changed") {
        setActionError("Phí SOS đã thay đổi. Xem mức phí mới rồi xác nhận lại.");
        setRevision((value) => value + 1);
        return;
      }
      setActionError(message === "Insufficient wallet balance"
        ? "Số dư ví không đủ để thanh toán phí đăng SOS. Vui lòng nạp thêm tiền." : message);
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
    <div className="flex min-h-full w-full flex-col bg-page-background">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-7 px-6 py-10 mobile:gap-5 mobile:px-4 mobile:pt-6 mobile:pb-24">
        <header className="flex w-full flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col items-start gap-2">
            <Badge variant="error">SOS · TÌM NGƯỜI GẤP</Badge>
            <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">Đăng tin tìm người SOS</h1>
            <p className="text-body font-body text-subtext-color">Chọn đội đang mở, thiết lập số người cần và xác nhận phí đăng tin.</p>
          </div>
          <Button variant="secondary" onClick={() => navigate("/nguoi-choi/quan-ly-doi")}>Về quản lý đội</Button>
        </header>

        {error && <PlayerError message={error} onRetry={retry} />}
        {notice && <p role="status" className="w-full rounded-xl border border-success-100 bg-success-50 p-4 text-body text-success-800">{notice}</p>}
        {actionError && <p role="alert" className="w-full rounded-xl border border-error-100 bg-error-50 p-4 text-body text-error-700">{actionError}</p>}
        {loading && <PlayerLoading />}

        {!loading && !error && teams.length === 0 && (
          <PlayerEmpty>
            Bạn chưa có đội đang mở nào để đăng SOS.{" "}
            <button type="button" className="font-semibold text-brand-700 underline" onClick={() => navigate("/nguoi-choi/doi-cua-toi")}>Xem đội của tôi</button>
          </PlayerEmpty>
        )}

        {!loading && !error && teams.length > 0 && (
          <div className="flex w-full flex-col gap-6">
            <section className="flex w-full flex-col gap-4 rounded-2xl border border-neutral-border bg-white p-6 shadow-sm mobile:p-4">
              <div>
                <h2 className="text-heading-3 font-heading-3 text-default-font">1. Chọn đội cần người</h2>
                <p className="mt-1 text-caption font-caption text-subtext-color">Chỉ đội đang mở và còn chỗ mới có thể đăng SOS.</p>
              </div>
              <div className="grid w-full grid-cols-2 gap-3 mobile:grid-cols-1">
                {teams.map((team) => (
                  <button
                    key={team.id}
                    type="button"
                    aria-pressed={selectedId === team.id}
                    onClick={() => setSelectedId(team.id)}
                    className={`flex min-w-0 flex-col gap-1 rounded-xl border p-4 text-left transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                      selectedId === team.id ? "border-brand-600 bg-brand-50" : "border-neutral-border bg-white hover:border-brand-300"
                    }`}
                  >
                    <span className="text-body-bold font-body-bold text-default-font">{team.sportName} · {team.venueName}</span>
                    <span className="text-caption font-caption text-subtext-color">
                      {formatVietnamDateTime(team.startsAt)} · {team.activePlayers}/{team.maxPlayers} người
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {selected && (
              <div className="grid w-full grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)] items-start gap-6 max-lg:grid-cols-1">
                <section className="flex min-w-0 flex-col gap-5 rounded-2xl border border-neutral-border bg-white p-6 shadow-sm mobile:p-4">
                  <div>
                    <h2 className="text-heading-3 font-heading-3 text-default-font">2. Thiết lập tin SOS</h2>
                    <p className="mt-1 text-caption font-caption text-subtext-color">Thông tin này sẽ hiển thị cho người chơi tìm đội.</p>
                  </div>
                  <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-border bg-neutral-50 p-4">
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

                  <div className="grid w-full grid-cols-2 items-stretch gap-4 mobile:grid-cols-1">
                    <div className="flex flex-col items-start gap-2">
                      <span className="text-caption-bold font-caption-bold text-default-font">Số người cần</span>
                      <div className="flex h-11 w-full items-center justify-between rounded-lg border border-neutral-border px-2">
                        <button
                          type="button"
                          aria-label="Giảm số người cần"
                          disabled={neededPlayers <= 1}
                          onClick={() => setNeededPlayers((value) => Math.max(1, value - 1))}
                          className="flex h-8 w-8 flex-none items-center justify-center rounded-md bg-neutral-100 disabled:opacity-40"
                        >
                          <span className="text-body-bold font-body-bold text-default-font">−</span>
                        </button>
                        <span className="text-body-bold font-body-bold text-default-font">{neededPlayers}</span>
                        <button
                          type="button"
                          aria-label="Tăng số người cần"
                          disabled={neededPlayers >= Math.min(10, availablePlaces)}
                          onClick={() => setNeededPlayers((value) => Math.min(10, availablePlaces, value + 1))}
                          className="flex h-8 w-8 flex-none items-center justify-center rounded-md bg-neutral-100 disabled:opacity-40"
                        >
                          <span className="text-body-bold font-body-bold text-default-font">+</span>
                        </button>
                      </div>
                      <span className="text-caption font-caption text-subtext-color">Đội còn {availablePlaces} chỗ trống.</span>
                    </div>
                    <div className="flex flex-col items-start gap-2">
                      <span className="text-caption-bold font-caption-bold text-default-font">Trình độ</span>
                      <div className="flex h-11 w-full items-center rounded-lg border border-neutral-border bg-neutral-50 px-3">
                        <span className="text-body font-body text-default-font">Theo trình độ đội (mọi trình độ)</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex w-full flex-col items-start gap-1">
                    <span className="text-caption-bold font-caption-bold text-default-font">Tiền cọc mỗi người</span>
                    <div className="flex h-11 w-full items-center rounded-lg border border-neutral-border bg-neutral-50 px-3">
                      <span className="text-body-bold font-body-bold text-default-font">{moneyVnd(costPerPlayer)}</span>
                    </div>
                    <span className="text-caption font-caption text-subtext-color">
                      Theo quy tắc chia tiền của đội, không chỉnh sửa tại đây.
                    </span>
                  </div>

                  <div className="flex w-full flex-col items-start gap-2 border-t border-neutral-border pt-5">
                    <span className="text-caption-bold font-caption-bold text-default-font">Bán kính hiển thị tin</span>
                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Bán kính hiển thị tin">
                      {RADIUS_OPTIONS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={radiusKm === item}
                          onClick={() => setRadiusKm(item)}
                          className={`flex items-center rounded-lg border px-4 py-2 transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                            radiusKm === item ? "border-brand-600 bg-brand-50" : "border-neutral-border bg-white hover:border-brand-300"
                          }`}
                        >
                          <span className={`text-caption-bold font-caption-bold ${radiusKm === item ? "text-brand-700" : "text-default-font"}`}>{item} km</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-caption font-caption text-subtext-color">Người chơi trong khu vực phù hợp có thể tìm thấy tin của bạn.</p>
                  </div>
                </section>

                <aside className="flex min-w-0 flex-col gap-5">
                  <section className="flex w-full flex-col gap-3 rounded-2xl border border-neutral-border bg-white p-5 shadow-sm">
                    <h2 className="text-body-bold font-body-bold text-default-font">Xem trước tin đăng</h2>
                    <div className="flex w-full flex-col gap-3 rounded-xl border border-error-100 bg-error-50 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="error">SOS</Badge>
                        <Badge variant={sportBadgeVariant(selected.sportCode)}>{selected.sportName}</Badge>
                      </div>
                      <h3 className="text-body-bold font-body-bold text-default-font">
                        {selected.sportName} tại {selected.venueName} cần {neededPlayers} người
                      </h3>
                      <p className="text-caption font-caption text-subtext-color">
                        {formatVietnamDateTime(selected.startsAt)} · {selected.areaName}, {selected.city}
                      </p>
                      <p className="border-t border-error-100 pt-3 text-caption font-caption text-default-font">
                        {moneyVnd(costPerPlayer)}/người · trong {radiusKm} km
                      </p>
                    </div>
                  </section>

                  <section className="flex w-full flex-col gap-4 rounded-2xl border border-neutral-border bg-white p-5 shadow-sm">
                    <div>
                      <h2 className="text-body-bold font-body-bold text-default-font">3. Xác nhận đăng tin</h2>
                      <p className="mt-1 text-caption font-caption text-subtext-color">Phí dịch vụ cho mỗi lần đăng thành công</p>
                    </div>
                    <div className="flex flex-wrap items-end justify-between gap-2 border-y border-neutral-border py-4">
                      <span className="text-body font-body text-subtext-color">Phí đăng SOS</span>
                      <strong className="text-heading-3 font-heading-3 text-default-font">
                        {postingFee === null ? "Đang tải..." : moneyVnd(postingFee)}
                      </strong>
                    </div>
                    <p className="text-caption font-caption text-subtext-color">
                      {postingFee === 0 ? "Miễn phí theo cấu hình hiện tại." : "Trừ từ ví SportSync khi đăng thành công. Đóng tin không hoàn phí."}
                    </p>
                    {hasOpenForSelected && (
                      <p className="w-full rounded-lg bg-warning-50 p-3 text-caption text-warning-800">
                        Đội này đang có tin SOS mở. Đóng tin cũ trước khi đăng tin mới.
                      </p>
                    )}
                    {neededPlayers > availablePlaces && (
                      <p role="alert" className="w-full rounded-lg bg-warning-50 p-3 text-caption text-warning-800">
                        Đội chỉ còn {availablePlaces} chỗ trống. Hãy giảm số người cần tìm.
                      </p>
                    )}
                    {actionError.includes("Số dư ví không đủ") && (
                      <Button variant="secondary" onClick={() => navigate("/nguoi-choi/giao-dich-cua-toi")}>Nạp tiền vào ví</Button>
                    )}
                    <Button className="w-full" disabled={busy || hasOpenForSelected || postingFee === null || neededPlayers > availablePlaces} onClick={() => void submit()}>
                      {busy ? "Đang xử lý…" : `Đăng tin SOS · ${moneyVnd(postingFee ?? 0)}`}
                    </Button>
                  </section>
                </aside>
              </div>
            )}
          </div>
        )}

        {!loading && !error && requests.length > 0 && (
          <section className="flex w-full flex-col gap-4">
            <div>
              <h2 className="text-heading-3 font-heading-3 text-default-font">Tin SOS đã đăng</h2>
              <p className="mt-1 text-caption font-caption text-subtext-color">Quản lý tin đang mở và xem lại các tin đã đóng.</p>
            </div>
            {requests.map((request) => (
              <article key={request.id} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-border bg-white p-5 shadow-sm mobile:p-4">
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
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

export default PostSosMatch;
