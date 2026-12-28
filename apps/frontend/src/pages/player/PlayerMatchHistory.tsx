"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { formatVietnamTime } from "@/lib/matches-api";
import {
  getPlayerHistory, sportBadgeVariant, sportInitials, teamStatusLabel,
  type PlayerHistory, type PlayerTeam,
} from "@/lib/player-api";
import { moneyVnd, PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

type StatusFilter = "all" | "completed" | "review" | "cancelled";

function dateTimeLabel(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(iso));
}

function rowCategory(team: PlayerTeam): StatusFilter {
  const status = team.status.toUpperCase();
  if (team.needsReview) return "review";
  if (["CANCELLED", "CLOSED", "EXPIRED"].includes(status)) return "cancelled";
  return "completed";
}

function PlayerMatchHistory() {
  const navigate = useNavigate();
  const [data, setData] = useState<PlayerHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPlayerHistory(controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setData(result); setError(""); } })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải lịch sử ghép trận.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const matches = useMemo(() => data?.matches ?? [], [data]);
  const sports = useMemo(() => {
    const map = new Map<string, string>();
    for (const match of matches) map.set(match.sportCode, match.sportName);
    return [...map.entries()];
  }, [matches]);
  const counts = useMemo(() => ({
    all: matches.length,
    completed: matches.filter((item) => rowCategory(item) === "completed").length,
    review: matches.filter((item) => rowCategory(item) === "review").length,
    cancelled: matches.filter((item) => rowCategory(item) === "cancelled").length,
  }), [matches]);
  const visible = useMemo(() => matches.filter((match) =>
    (statusFilter === "all" || rowCategory(match) === statusFilter) &&
    (sportFilter === "ALL" || match.sportCode === sportFilter)), [matches, statusFilter, sportFilter]);

  return (
    <div className="flex min-h-full w-full flex-col items-start gap-2 bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col items-start gap-6 px-8 py-8 mobile:px-4 mobile:py-5">
        <div className="flex w-full items-start justify-between gap-4 mobile:flex-col">
          <div className="flex flex-col items-start gap-1.5">
            <span className="cursor-pointer text-caption font-caption text-subtext-color" onClick={() => navigate("/nguoi-choi/doi-cua-toi")}>
              Đội của tôi / Lịch sử ghép trận
            </span>
            <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">
              Lịch sử ghép trận
            </h1>
            <p className="text-body font-body text-subtext-color">
              Theo dõi toàn bộ các trận đã tham gia, trạng thái điểm danh, đánh giá đồng đội và hoàn tiền.
            </p>
          </div>
          <Button variant="secondary" onClick={() => navigate("/nguoi-choi/doi-cua-toi")}>Quay lại Đội của tôi</Button>
        </div>

        {loading && <PlayerLoading />}
        {!loading && error && <PlayerError message={error} onRetry={retry} />}
        {!loading && !error && data && (
          <>
            <div className="grid w-full grid-cols-3 items-stretch gap-4 mobile:grid-cols-1">
              <div className="flex flex-col items-start gap-1 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm">
                <span className="text-caption font-caption text-subtext-color">Tổng trận đã tham gia</span>
                <span className="text-heading-1 font-heading-1 text-default-font">{data.stats.total} trận</span>
                <span className="text-caption font-caption text-success-700">{data.stats.attended}/{data.stats.total} trận có mặt đúng giờ</span>
              </div>
              <div className="flex flex-col items-start gap-1 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm">
                <span className="text-caption font-caption text-subtext-color">Tỷ lệ điểm danh thành công</span>
                <span className="text-heading-1 font-heading-1 text-brand-700">{data.stats.attendanceRate.toLocaleString("vi-VN")}%</span>
                <span className="text-caption font-caption text-subtext-color">Trust Score hiện tại: {data.stats.trustScore} điểm</span>
              </div>
              <div className="flex flex-col items-start gap-1 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm">
                <span className="text-caption font-caption text-subtext-color">Cần đánh giá đồng đội</span>
                <span className="text-heading-1 font-heading-1 text-warning-700">{data.stats.pendingReviews} trận</span>
                <span className="text-caption font-caption text-subtext-color">Mở đánh giá trong 48 giờ sau trận</span>
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {([
                  ["all", "Tất cả"], ["completed", "Hoàn thành"], ["review", "Cần đánh giá"], ["cancelled", "Đã hủy / Hoàn tiền"],
                ] as [StatusFilter, string][]).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    className={`flex cursor-pointer items-center rounded-full px-3.5 py-1.5 ${statusFilter === key ? "bg-brand-600" : "border border-solid border-neutral-border bg-white hover:bg-neutral-50"}`}
                  >
                    <span className={`text-caption-bold font-caption-bold ${statusFilter === key ? "text-white" : key === "review" ? "text-warning-700" : "text-default-font"}`}>
                      {label} · {counts[key]}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSportFilter("ALL")}
                  className={`cursor-pointer rounded-full px-3 py-1 text-caption ${sportFilter === "ALL" ? "bg-brand-50 font-caption-bold text-brand-700" : "border border-solid border-neutral-border bg-white text-subtext-color"}`}
                >
                  Tất cả môn
                </button>
                {sports.map(([code, name]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setSportFilter(code)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-caption ${sportFilter === code ? "bg-brand-50 font-caption-bold text-brand-700" : "border border-solid border-neutral-border bg-white text-subtext-color"}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex w-full flex-col items-start gap-3">
              {visible.length === 0 && <PlayerEmpty>Bạn chưa có trận nào trong mục này.</PlayerEmpty>}
              {visible.map((match) => {
                const category = rowCategory(match);
                const cancelled = category === "cancelled";
                return (
                  <div key={match.id} className="flex w-full items-center justify-between gap-4 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm mobile:flex-col mobile:items-start">
                    <div className="flex items-start gap-4">
                      <div className={`flex h-12 w-12 flex-none items-center justify-center rounded-xl ${cancelled ? "bg-error-50" : "bg-brand-50"}`}>
                        <span className={`text-body-bold font-body-bold ${cancelled ? "text-error-700" : "text-brand-700"}`}>
                          {sportInitials(match.sportName)}
                        </span>
                      </div>
                      <div className="flex flex-col items-start gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={sportBadgeVariant(match.sportCode)}>{match.sportName}</Badge>
                          {match.needsReview && <Badge variant="warning">Cần đánh giá đồng đội</Badge>}
                          {!match.needsReview && cancelled && <Badge variant="neutral">{teamStatusLabel(match.status)}</Badge>}
                          {!match.needsReview && !cancelled && <Badge variant="success">{teamStatusLabel(match.status)}</Badge>}
                        </div>
                        <span className="text-heading-3 font-heading-3 text-default-font">
                          {match.sportName} · {match.venueName}
                        </span>
                        <span className="text-caption font-caption text-subtext-color">
                          {dateTimeLabel(match.startsAt)} · {formatVietnamTime(match.startsAt)} – {formatVietnamTime(match.endsAt)} · {match.venueName}, {match.areaName}
                        </span>
                        <span className="text-caption font-caption text-subtext-color">
                          Đội trưởng: {match.hostName} · {match.attendanceStatus === "PRESENT" ? "Đã điểm danh" : "Chưa điểm danh"} · Cọc {moneyVnd(match.depositAmount)} ({match.paymentStatus === "PAID" ? "Đã thanh toán" : match.paymentStatus === "PENDING" ? "Chờ thanh toán" : "Chưa giao dịch"})
                        </span>
                        {cancelled && match.cancelReason && (
                          <span className="text-caption font-caption text-subtext-color">
                            Lý do hủy: {match.cancelReason}{match.refundTotal > 0 ? ` · Đã ghi nhận hoàn ${moneyVnd(match.refundTotal)}` : ""}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-none items-center gap-2 mobile:w-full">
                      {match.needsReview && (
                        <Button variant="primary" onClick={() => navigate("/nguoi-choi/danh-gia-nguoi-choi")}>Đánh giá đồng đội</Button>
                      )}
                      {!match.needsReview && cancelled && (
                        <Button variant="secondary" onClick={() => navigate("/nguoi-choi/giao-dich-cua-toi")}>Xem hoàn tiền</Button>
                      )}
                      {!match.needsReview && !cancelled && (
                        <Button variant="secondary" onClick={() => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${match.id}`)}>Xem chi tiết</Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default PlayerMatchHistory;
