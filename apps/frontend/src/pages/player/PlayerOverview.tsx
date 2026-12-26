"use client";

import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { formatVietnamDateTime, formatVietnamTime } from "@/lib/matches-api";
import { updatePlayerProfile } from "@/lib/player-profile-api";
import {
  getPlayerOverview, skillLevelLabel, sportBadgeVariant, teamStatusLabel,
  type PlayerOverview as PlayerOverviewData, type PlayerTeam,
} from "@/lib/player-api";
import { dayParts, moneyVnd, PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

function statusBadgeVariant(team: PlayerTeam): "success" | "warning" | "neutral" | "error" {
  const status = team.status.toUpperCase();
  if (["CANCELLED", "CLOSED", "EXPIRED"].includes(status)) return "error";
  if (status === "PENDING_SETTLEMENT" || status === "DRAFT") return "warning";
  if (status === "COMPLETED") return "success";
  return "neutral";
}

function PlayerOverview() {
  const navigate = useNavigate();
  const [data, setData] = useState<PlayerOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [savingReady, setSavingReady] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getPlayerOverview(controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setData(result); setError(""); } })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải tổng quan.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  async function toggleReady() {
    if (!data || savingReady) return;
    setSavingReady(true);
    setActionError("");
    try {
      const profile = await updatePlayerProfile({
        displayName: data.profile.displayName,
        bio: data.profile.bio,
        readyToPlay: !data.profile.readyToPlay,
      });
      setData((current) => current && { ...current, profile: { ...current.profile, ...profile } });
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Không thể cập nhật trạng thái.");
    } finally {
      setSavingReady(false);
    }
  }

  if (loading && !data) {
    return (
      <div className="flex min-h-full w-full flex-col items-start bg-page-background">
        <AppHeader mode="player" />
        <main className="mx-auto w-full max-w-[1280px] px-8 py-6 mobile:px-4"><PlayerLoading /></main>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-full w-full flex-col items-start bg-page-background">
        <AppHeader mode="player" />
        <main className="mx-auto w-full max-w-[1280px] px-8 py-6 mobile:px-4"><PlayerError message={error} onRetry={retry} /></main>
      </div>
    );
  }

  if (!data) return null;

  const pendingPayment = data.actionItems.pendingPayment;
  const upcoming = data.upcomingTeams;

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-page-background">
      <AppHeader mode="player" />
      <div className="flex w-full flex-col items-start">
        <div className="flex w-full flex-col items-start gap-6 px-8 py-6 mobile:gap-4 mobile:px-4 mobile:py-4">
          <div className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start">
            <div className="flex flex-col items-start gap-1">
              <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">
                Chào {data.profile.displayName || "bạn"}
              </h1>
              <span className="text-body font-body text-subtext-color">
                Bạn có {data.upcomingCount} đội sắp tới và {data.pendingReviewCount} việc cần xử lý.
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-solid border-neutral-border bg-default-background px-4 py-2.5">
              <div className="flex flex-col items-start">
                <span className="text-caption font-caption text-subtext-color">Trạng thái của bạn</span>
                <span className={data.profile.readyToPlay ? "text-body-bold font-body-bold text-success-700" : "text-body-bold font-body-bold text-subtext-color"}>
                  {data.profile.readyToPlay ? "Sẵn sàng tham gia" : "Tạm nghỉ"}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={data.profile.readyToPlay}
                aria-label="Sẵn sàng tham gia"
                disabled={savingReady}
                onClick={() => void toggleReady()}
                className={`flex h-6 w-11 flex-none items-center rounded-full px-0.5 disabled:opacity-50 ${data.profile.readyToPlay ? "justify-end bg-success-600" : "justify-start bg-neutral-300"}`}
              >
                <span className="flex h-5 w-5 flex-none items-start rounded-full bg-white shadow-sm" />
              </button>
            </div>
          </div>
          {actionError && <p role="alert" className="w-full rounded-lg bg-error-50 px-4 py-2 text-caption text-error-700">{actionError}</p>}

          <div className="grid w-full grid-cols-2 items-stretch gap-4 mobile:grid-cols-1">
            {pendingPayment && (
              <div className="flex items-center gap-4 rounded-xl border border-solid border-warning-500 bg-warning-50 px-5 py-4">
                <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1">
                  <span className="text-caption-bold font-caption-bold text-warning-800">Cần thanh toán</span>
                  <span className="text-body-bold font-body-bold text-default-font">
                    {pendingPayment.sportName} · {moneyVnd(pendingPayment.myPaymentAmount ?? pendingPayment.depositAmount)}
                  </span>
                  <span className="text-caption font-caption text-warning-800">
                    Hạn chốt đội {formatVietnamDateTime(pendingPayment.cutoffAt)}
                  </span>
                </div>
                <Button size="small" onClick={() => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${pendingPayment.id}`)}>
                  Thanh toán
                </Button>
              </div>
            )}
            {data.pendingReviewCount > 0 && (
              <div className="flex items-center gap-4 rounded-xl border border-solid border-success-600 bg-success-50 px-5 py-4">
                <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1">
                  <span className="text-caption-bold font-caption-bold text-success-800">Chờ bạn đánh giá</span>
                  <span className="text-body-bold font-body-bold text-default-font">
                    {data.pendingReviewCount} trận đã tham gia
                  </span>
                  <span className="text-caption font-caption text-success-800">Đánh giá đồng đội sau mỗi buổi chơi.</span>
                </div>
                <Button variant="dark" size="small" onClick={() => navigate("/nguoi-choi/danh-gia-nguoi-choi")}>
                  Đánh giá
                </Button>
              </div>
            )}
            {!pendingPayment && data.pendingReviewCount === 0 && (
              <div className="flex items-center gap-4 rounded-xl border border-solid border-neutral-border bg-white px-5 py-4">
                <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1">
                  <span className="text-caption-bold font-caption-bold text-success-800">Không có việc cần xử lý</span>
                  <span className="text-body font-body text-subtext-color">Bạn đã hoàn tất thanh toán và đánh giá.</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex w-full items-start gap-6 mobile:flex-col mobile:items-stretch">
            <div className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-5 mobile:px-4">
              <div className="flex w-full items-center justify-between">
                <span className="text-heading-3 font-heading-3 text-default-font">Đội sắp tới</span>
                <span className="cursor-pointer text-caption-bold font-caption-bold text-brand-700" onClick={() => navigate("/nguoi-choi/doi-cua-toi")}>
                  Xem tất cả
                </span>
              </div>
              {upcoming.length === 0 && <PlayerEmpty>Bạn chưa có đội nào sắp tới. <span className="cursor-pointer font-semibold text-brand-700" onClick={() => navigate("/kham-pha-doi")}>Khám phá đội</span></PlayerEmpty>}
              {upcoming.map((team) => {
                const date = dayParts(team.startsAt);
                return (
                  <div
                    key={team.id}
                    className="flex w-full cursor-pointer items-center gap-4 rounded-lg border border-solid border-neutral-border px-4 py-3 mobile:gap-3 mobile:px-3"
                    onClick={() => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${team.id}`)}
                  >
                    <div className="flex w-14 flex-none flex-col items-center rounded-md bg-brand-50 py-2">
                      <span className="text-caption-bold font-caption-bold text-brand-700">{date.weekday}</span>
                      <span className="text-heading-2 font-heading-2 text-brand-700">{date.day}</span>
                    </div>
                    <div className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={sportBadgeVariant(team.sportCode)}>{team.sportName}</Badge>
                        <Badge variant={statusBadgeVariant(team)}>{teamStatusLabel(team.status)}</Badge>
                        {team.isHost && <Badge variant="brand">Bạn tổ chức</Badge>}
                      </div>
                      <span className="text-body-bold font-body-bold text-default-font">
                        {team.sportName} · {team.venueName}
                      </span>
                      <span className="text-caption font-caption text-subtext-color">
                        {formatVietnamTime(team.startsAt)} – {formatVietnamTime(team.endsAt)} · {team.venueName}, {team.areaName} · {team.courtName}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-1 mobile:hidden">
                      <span className="text-caption font-caption text-subtext-color">{team.activePlayers}/{team.maxPlayers} người</span>
                      <span className="text-caption-bold font-caption-bold text-neutral-700">{team.paymentStatus === "PENDING" ? "Chờ thanh toán" : team.paymentStatus === "PAID" ? "Đã thanh toán" : team.isHost ? "Đội trưởng" : "Đã giữ chỗ"}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex w-80 flex-none flex-col items-start gap-4 mobile:w-full mobile:flex-none">
              <div className="flex w-full flex-col items-start gap-4 rounded-xl bg-neutral-900 px-5 py-5">
                <div className="flex w-full items-center justify-between">
                  <span className="text-body-bold font-body-bold text-white">Trust Score</span>
                  <span className="cursor-pointer text-caption-bold font-caption-bold text-accent-300" onClick={() => navigate("/nguoi-choi/trust-score")}>
                    Xem chi tiết
                  </span>
                </div>
                <div className="flex items-end gap-2">
                  <span className="text-display font-display text-white">{data.reputation.score}</span>
                  <span className="pb-3 text-caption font-caption text-neutral-300">
                    {data.reputation.delta30d > 0 ? `+${data.reputation.delta30d}` : data.reputation.delta30d} trong 30 ngày qua
                  </span>
                </div>
                <div className="flex w-full flex-col items-start gap-2 border-t border-solid border-neutral-700 pt-3">
                  <div className="flex w-full items-center justify-between">
                    <span className="text-caption font-caption text-neutral-300">Cập nhật gần nhất</span>
                    <span className="text-caption-bold font-caption-bold text-white">{formatVietnamDateTime(data.reputation.updatedAt)}</span>
                  </div>
                  <div className="flex w-full items-center justify-between">
                    <span className="text-caption font-caption text-neutral-300">Trận sắp tới</span>
                    <span className="text-caption-bold font-caption-bold text-white">{data.upcomingCount} đội</span>
                  </div>
                </div>
              </div>

              <div className="flex w-full flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5">
                <div className="flex w-full items-center justify-between">
                  <span className="text-body-bold font-body-bold text-default-font">Trình độ của bạn</span>
                  <span className="cursor-pointer text-caption-bold font-caption-bold text-brand-700" onClick={() => navigate("/nguoi-choi/trinh-do-the-thao")}>
                    Cập nhật
                  </span>
                </div>
                {data.skills.length === 0 && <span className="text-body font-body text-subtext-color">Chưa có môn thể thao nào.</span>}
                {data.skills.map((skill) => (
                  <div key={skill.sportId} className="flex w-full items-center justify-between">
                    <Badge variant={sportBadgeVariant(skill.sportCode)}>{skill.sportName}</Badge>
                    <span className={skill.selfLevel == null ? "text-body font-body text-subtext-color" : "text-body-bold font-body-bold text-default-font"}>
                      {skillLevelLabel(skill.selfLevel)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex w-full flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5">
                <span className="text-body-bold font-body-bold text-default-font">Chờ bạn đánh giá</span>
                {data.pendingReviewCount === 0 ? (
                  <span className="text-caption font-caption text-subtext-color">Bạn đã đánh giá đủ đồng đội gần đây.</span>
                ) : (
                  <div className="flex w-full items-center gap-3">
                    <div className="flex grow shrink-0 basis-0 flex-col items-start">
                      <span className="text-body font-body text-default-font">{data.pendingReviewCount} trận đã hoàn thành</span>
                      <span className="text-caption font-caption text-subtext-color">Mở đánh giá sau mỗi trận</span>
                    </div>
                    <Button variant="secondary" size="small" onClick={() => navigate("/nguoi-choi/danh-gia-nguoi-choi")}>
                      Đánh giá
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlayerOverview;
