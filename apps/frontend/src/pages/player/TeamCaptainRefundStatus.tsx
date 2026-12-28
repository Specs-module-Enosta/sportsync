"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { formatVietnamDateTime, validUuid } from "@/lib/matches-api";
import {
  getPlayerTeam, getPlayerTeams, refundStatusLabel, sportBadgeVariant, teamStatusLabel,
  type PlayerTeam, type PlayerTeamDetail,
} from "@/lib/player-api";
import { moneyVnd, PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

function badgeForStatus(status: string): "success" | "warning" | "error" | "neutral" {
  switch (status.toUpperCase()) {
    case "COMPLETED": return "success";
    case "FAILED": return "error";
    case "PENDING": return "warning";
    default: return "neutral";
  }
}

function TeamCaptainRefundStatus() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryMatchId = validUuid(searchParams.get("matchId")) ? searchParams.get("matchId") : null;
  const [hostedTeams, setHostedTeams] = useState<PlayerTeam[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(queryMatchId);
  const [detail, setDetail] = useState<PlayerTeamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(Boolean(queryMatchId));
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPlayerTeams("all", controller.signal)
      .then((teams) => {
        if (controller.signal.aborted) return;
        const hosted = teams.filter((team) => team.isHost);
        setHostedTeams(hosted);
        setSelectedId((current) => current ?? hosted.find((team) => team.refundTotal > 0)?.id ?? hosted[0]?.id ?? null);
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
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải thông tin hoàn tiền.");
      })
      .finally(() => { if (!controller.signal.aborted) setDetailLoading(false); });
    return () => controller.abort();
  }, [selectedId, revision]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const refunds = detail?.refunds ?? [];
  const nameByUserId = useMemo(() => {
    const map = new Map<string, string>();
    for (const participant of detail?.participants ?? []) map.set(participant.userId, participant.displayName);
    return map;
  }, [detail]);
  const total = refunds.reduce((sum, refund) => sum + refund.amount, 0);
  const pendingCount = refunds.filter((refund) => refund.status.toUpperCase() === "PENDING").length;
  const failedCount = refunds.filter((refund) => refund.status.toUpperCase() === "FAILED").length;
  const latest = refunds[0]?.createdAt ?? null;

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
            <span className="cursor-pointer text-caption font-caption text-subtext-color" onClick={() => navigate("/nguoi-choi/doi-cua-toi")}>
              Đội của tôi / Trạng thái hoàn tiền
            </span>
            <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">Trạng thái hoàn tiền</h1>
            <p className="text-body font-body text-subtext-color">Trạng thái của từng khoản được cập nhật theo kết quả từ đối tác thanh toán.</p>
          </div>
          <Button variant="secondary" onClick={() => navigate("/nguoi-choi/quan-ly-doi")}>Quay lại quản lý đội</Button>
        </div>

        {error && <PlayerError message={error} onRetry={retry} />}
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
                onClick={() => { setDetail(null); setDetailLoading(true); setSelectedId(team.id); }}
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
            <section className="flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-border bg-white px-6 py-5">
              <div className="flex w-full flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col items-start gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={detail.team.status.toUpperCase() === "CANCELLED" ? "error" : "brand"}>{teamStatusLabel(detail.team.status)}</Badge>
                    <Badge variant={sportBadgeVariant(detail.team.sportCode)}>{detail.team.sportName}</Badge>
                  </div>
                  <span className="text-heading-2 font-heading-2 text-default-font">
                    {detail.team.sportName} · {detail.team.venueName}
                  </span>
                </div>
                <div className="flex flex-col items-end gap-0.5 mobile:items-start">
                  <span className="text-caption font-caption text-subtext-color">Tổng đã ghi nhận hoàn</span>
                  <span className="text-body-bold font-body-bold text-default-font">{moneyVnd(total)} · {refunds.length} khoản</span>
                </div>
              </div>
              <div className="grid w-full grid-cols-3 gap-3 mobile:grid-cols-1">
                <div className="rounded-lg bg-neutral-50 px-4 py-3">
                  <span className="block text-caption font-caption text-subtext-color">Lý do hủy</span>
                  <span className="text-body-bold font-body-bold text-default-font">{detail.team.cancelReason || "Không có / đội chưa hủy"}</span>
                </div>
                <div className="rounded-lg bg-neutral-50 px-4 py-3">
                  <span className="block text-caption font-caption text-subtext-color">Hạn chốt đội</span>
                  <span className="text-body-bold font-body-bold text-default-font">{formatVietnamDateTime(detail.team.cutoffAt)}</span>
                </div>
                <div className="rounded-lg bg-neutral-50 px-4 py-3">
                  <span className="block text-caption font-caption text-subtext-color">Lịch chơi dự kiến</span>
                  <span className="text-body-bold font-body-bold text-default-font">{formatVietnamDateTime(detail.team.startsAt)}</span>
                </div>
              </div>
            </section>

            <section className="flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-border bg-white px-6 py-5">
              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                <h2 className="text-heading-3 font-heading-3 text-default-font">Hoàn tiền theo thành viên</h2>
                <span className="text-caption font-caption text-subtext-color">
                  {latest ? `Cập nhật lúc ${formatVietnamDateTime(latest)}` : "Chưa có khoản hoàn tiền"}
                </span>
              </div>
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-body">
                  <thead>
                    <tr className="text-caption text-subtext-color">
                      <th className="pb-2">Thành viên</th>
                      <th className="pb-2">Lý do hoàn</th>
                      <th className="pb-2">Số tiền</th>
                      <th className="pb-2">Trạng thái</th>
                      <th className="pb-2">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {refunds.length === 0 && (
                      <tr><td colSpan={5} className="py-6 text-center text-subtext-color">Chưa có khoản hoàn tiền nào cho đội này.</td></tr>
                    )}
                    {refunds.map((refund) => (
                      <tr key={refund.id} className="border-t border-solid border-neutral-200 align-top">
                        <td className="py-3">
                          <span className="font-semibold text-default-font">{nameByUserId.get(refund.userId) ?? refund.userId.slice(0, 8)}</span>
                          {refund.userId === detail.team.hostUserId && <span className="text-caption text-subtext-color"> (bạn)</span>}
                        </td>
                        <td className="py-3 text-neutral-700">{refund.reason}</td>
                        <td className="py-3 font-semibold text-default-font">{moneyVnd(refund.amount)}</td>
                        <td className="py-3"><Badge variant={badgeForStatus(refund.status)}>{refundStatusLabel(refund.status)}</Badge></td>
                        <td className="py-3 text-caption text-subtext-color">{formatVietnamDateTime(refund.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="flex w-full flex-col items-start gap-3 rounded-2xl border border-solid border-neutral-border bg-white px-6 py-5">
              <h2 className="text-heading-3 font-heading-3 text-default-font">Các trạng thái</h2>
              <p className="text-body text-neutral-700">
                Chờ đối tác xác nhận → Đã hoàn (đối tác xác nhận) hoặc Thất bại – cần xử lý.
              </p>
              <div className="flex flex-wrap gap-4 text-caption text-subtext-color">
                <span>Đang chờ xác nhận: <strong className="text-default-font">{pendingCount}</strong></span>
                <span>Thất bại cần xử lý: <strong className="text-default-font">{failedCount}</strong></span>
              </div>
              {pendingCount > 0 && (
                <p className="w-full rounded-lg bg-warning-50 px-4 py-3 text-caption text-warning-800">
                  Một số khoản đang chờ đối tác thanh toán xác nhận. Trạng thái sẽ tự cập nhật khi đối tác phản hồi.
                </p>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default TeamCaptainRefundStatus;
