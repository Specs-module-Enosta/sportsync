"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { formatVietnamDateTime, formatVietnamTime, validUuid } from "@/lib/matches-api";
import {
  getPlayerTeam, getPlayerTeams, participantStatusLabel, removeFromWaitlist, sportBadgeVariant,
  teamStatusLabel, type PlayerTeam, type PlayerTeamDetail,
} from "@/lib/player-api";
import { moneyVnd, PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

function participantBadge(status: string): "success" | "warning" | "error" | "neutral" {
  switch (status.toUpperCase()) {
    case "PAID": return "success";
    case "HOLD": return "warning";
    case "WAITLISTED": return "neutral";
    default: return "error";
  }
}

function TeamCaptainWaitlistWithdrawals() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryMatchId = validUuid(searchParams.get("matchId")) ? searchParams.get("matchId") : null;
  const [hostedTeams, setHostedTeams] = useState<PlayerTeam[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(queryMatchId);
  const [detail, setDetail] = useState<PlayerTeamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(Boolean(queryMatchId));
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPlayerTeams("all", controller.signal)
      .then((teams) => {
        if (controller.signal.aborted) return;
        const hosted = teams.filter((team) => team.isHost);
        setHostedTeams(hosted);
        setSelectedId((current) => current ?? hosted.find((team) => team.status.toUpperCase() === "OPEN")?.id ?? hosted[0]?.id ?? null);
        setError("");
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải danh sách đội.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    getPlayerTeam(selectedId, controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setDetail(result); setError(""); } })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải thông tin đội.");
      })
      .finally(() => { if (!controller.signal.aborted) setDetailLoading(false); });
    return () => controller.abort();
  }, [selectedId, revision]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const participants = useMemo(() => detail?.participants ?? [], [detail]);
  const active = useMemo(() =>
    participants.filter((item) => ["PAID", "HOLD"].includes(item.status.toUpperCase())),
  [participants]);
  const waitlisted = useMemo(() =>
    participants
      .filter((item) => item.status.toUpperCase() === "WAITLISTED")
      .sort((first, second) => (first.waitlistPosition ?? 0) - (second.waitlistPosition ?? 0)),
  [participants]);
  const left = useMemo(() =>
    participants
      .filter((item) => ["WITHDRAWN", "REMOVED", "CANCELLED", "EXPIRED"].includes(item.status.toUpperCase()))
      .sort((first, second) => Date.parse(second.leftAt ?? second.joinedAt) - Date.parse(first.leftAt ?? first.joinedAt)),
  [participants]);

  async function removeWaiting(participantId: string, name: string) {
    if (!selectedId || busyId) return;
    if (!window.confirm(`Xóa ${name} khỏi danh sách chờ?`)) return;
    setBusyId(participantId);
    setActionError("");
    setNotice("");
    try {
      await removeFromWaitlist(selectedId, participantId);
      setNotice(`Đã xóa ${name} khỏi danh sách chờ.`);
      setRevision((value) => value + 1);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Không thể xóa khỏi danh sách chờ.");
    } finally {
      setBusyId("");
    }
  }

  if (loading && hostedTeams.length === 0) {
    return (
      <div className="flex min-h-full w-full flex-col items-start bg-page-background">
        <AppHeader mode="player" />
        <main className="mx-auto w-full max-w-[1120px] px-8 py-8 mobile:px-4"><PlayerLoading /></main>
      </div>
    );
  }

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-page-background">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col items-start gap-5 px-6 py-8 mobile:px-4 mobile:py-5">
        <div className="flex w-full flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col items-start gap-1">
            <span className="cursor-pointer text-caption font-caption text-subtext-color" onClick={() => navigate("/nguoi-choi/quan-ly-doi")}>
              Đội đã tạo / Danh sách chờ và rút lui
            </span>
            <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">Danh sách chờ và yêu cầu rút lui</h1>
            <p className="text-body font-body text-subtext-color">
              Theo dõi thành viên đã rút lui và danh sách chờ của đội bạn tổ chức.
            </p>
          </div>
          <Button variant="secondary" onClick={() => navigate("/nguoi-choi/quan-ly-doi")}>Quay lại quản lý đội</Button>
        </div>

        {error && <PlayerError message={error} onRetry={retry} />}
        {notice && <p role="status" className="w-full rounded-lg bg-success-50 px-4 py-2 text-body text-success-800">{notice}</p>}
        {actionError && <p role="alert" className="w-full rounded-lg bg-error-50 px-4 py-2 text-body text-error-700">{actionError}</p>}
        {!error && !loading && hostedTeams.length === 0 && (
          <PlayerEmpty>
            Bạn chưa có đội nào do bạn tổ chức.{" "}
            <span className="cursor-pointer font-semibold text-brand-700" onClick={() => navigate("/tao-doi-1-thong-tin-doi")}>Tạo đội mới</span>
          </PlayerEmpty>
        )}
        {hostedTeams.length > 1 && (
          <div className="flex w-full flex-wrap items-center gap-2">
            <span className="text-caption font-caption text-subtext-color">Chọn đội:</span>
            {hostedTeams.map((team) => (
              <button
                key={team.id}
                type="button"
                onClick={() => { setDetail(null); setDetailLoading(true); setNotice(""); setActionError(""); setSelectedId(team.id); }}
                className={`rounded-full px-3 py-1 text-caption ${selectedId === team.id ? "bg-brand-600 font-caption-bold text-white" : "border border-solid border-neutral-border bg-white text-default-font"}`}
              >
                {team.sportName} · {formatVietnamDateTime(team.startsAt)}
              </button>
            ))}
          </div>
        )}
        {(loading || detailLoading) && !detail && <PlayerLoading />}

        {detail && (
          <>
            <section className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-solid border-neutral-border bg-white px-6 py-5">
              <div className="flex flex-col items-start gap-2">
                <div className="flex flex-wrap gap-2">
                  <Badge variant={sportBadgeVariant(detail.team.sportCode)}>{detail.team.sportName}</Badge>
                  <Badge variant={detail.team.status.toUpperCase() === "OPEN" ? "success" : "neutral"}>{teamStatusLabel(detail.team.status)}</Badge>
                </div>
                <span className="text-heading-3 font-heading-3 text-default-font">
                  Đội: {detail.team.sportName} · {formatVietnamDateTime(detail.team.startsAt)} · {formatVietnamTime(detail.team.startsAt)}–{formatVietnamTime(detail.team.endsAt)}
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-caption text-subtext-color">
                <span>Đang tham gia: <strong className="text-default-font">{active.length}/{detail.team.maxPlayers}</strong></span>
                <span>Danh sách chờ: <strong className="text-default-font">{waitlisted.length}</strong></span>
                <span>Đã rút / bị xóa: <strong className="text-default-font">{left.length}</strong></span>
              </div>
            </section>

            <section className="flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-border bg-white px-6 py-5">
              <div className="flex w-full items-center justify-between gap-3">
                <h2 className="text-heading-3 font-heading-3 text-default-font">Thành viên đang tham gia</h2>
                <span className="text-caption font-caption text-subtext-color">Còn {Math.max(0, detail.team.maxPlayers - active.length)} chỗ trống</span>
              </div>
              {active.length === 0 && <p className="text-body text-subtext-color">Chưa có thành viên nào đang tham gia.</p>}
              {active.map((member) => (
                <div key={member.id} className="flex w-full items-center justify-between gap-3 border-t border-solid border-neutral-100 py-3">
                  <div className="flex flex-col items-start">
                    <span className="text-body-bold font-body-bold text-default-font">{member.displayName}{member.userId === detail.team.hostUserId ? " (bạn)" : ""}</span>
                    <span className="text-caption font-caption text-subtext-color">
                      Vào lúc {formatVietnamDateTime(member.joinedAt)} · Cọc {moneyVnd(member.paymentAmount ?? detail.team.depositAmount)} · {member.paymentStatus === "PAID" ? "Đã thanh toán" : member.paymentStatus === "PENDING" ? "Chờ thanh toán" : "Chưa có giao dịch"}
                    </span>
                  </div>
                  <Badge variant={participantBadge(member.status)}>{participantStatusLabel(member.status)}</Badge>
                </div>
              ))}
            </section>

            <section className="flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-border bg-white px-6 py-5">
              <h2 className="text-heading-3 font-heading-3 text-default-font">Danh sách chờ</h2>
              {waitlisted.length === 0 && (
                <p className="text-body text-subtext-color">Hiện chưa có người chờ. Khi đội đủ người, người chơi có thể đăng ký vào danh sách chờ.</p>
              )}
              {waitlisted.map((member) => (
                <div key={member.id} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-solid border-neutral-border px-4 py-3">
                  <div className="flex flex-col items-start">
                    <span className="text-body-bold font-body-bold text-default-font">
                      #{member.waitlistPosition ?? "?"} · {member.displayName}
                    </span>
                    <span className="text-caption font-caption text-subtext-color">
                      Vào danh sách {formatVietnamDateTime(member.joinedAt)}
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="small"
                    disabled={busyId === member.id}
                    onClick={() => void removeWaiting(member.id, member.displayName)}
                  >
                    {busyId === member.id ? "Đang xử lý…" : "Xóa khỏi danh sách chờ"}
                  </Button>
                </div>
              ))}
            </section>

            <section className="flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-border bg-white px-6 py-5">
              <h2 className="text-heading-3 font-heading-3 text-default-font">Đã rút lui / bị xóa</h2>
              {left.length === 0 && <p className="text-body text-subtext-color">Chưa có thành viên nào rút lui khỏi đội này.</p>}
              {left.map((member) => (
                <div key={member.id} className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-solid border-neutral-100 py-3">
                  <div className="flex flex-col items-start">
                    <span className="text-body-bold font-body-bold text-default-font">{member.displayName}</span>
                    <span className="text-caption font-caption text-subtext-color">
                      {member.leftAt ? `Rời lúc ${formatVietnamDateTime(member.leftAt)}` : `Tham gia ${formatVietnamDateTime(member.joinedAt)}`}
                      {member.paymentStatus === "PAID" ? " · Đã thanh toán trước khi rời" : ""}
                    </span>
                  </div>
                  <Badge variant={participantBadge(member.status)}>{participantStatusLabel(member.status)}</Badge>
                </div>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default TeamCaptainWaitlistWithdrawals;
