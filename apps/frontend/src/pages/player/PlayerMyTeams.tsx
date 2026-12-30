"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { formatVietnamTime } from "@/lib/matches-api";
import {
  getPlayerTeams, sportBadgeVariant, sportInitials, teamStatusLabel, type PlayerTeam,
} from "@/lib/player-api";
import { moneyVnd, PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

type TabKey = "upcoming" | "joined" | "unpaid" | "hosted" | "review" | "completed" | "cancelled";

const TABS: { key: TabKey; label: string }[] = [
  { key: "upcoming", label: "Sắp diễn ra" },
  { key: "joined", label: "Đã tham gia" },
  { key: "unpaid", label: "Đang chờ thanh toán" },
  { key: "hosted", label: "Đã tạo" },
  { key: "review", label: "Cần đánh giá" },
  { key: "completed", label: "Đã hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
];

function dateTimeLabel(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "short", day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(iso));
}

function inTab(team: PlayerTeam, tab: TabKey): boolean {
  const status = team.status.toUpperCase();
  const cancelled = ["CANCELLED", "CLOSED", "EXPIRED"].includes(status);
  const upcoming = Date.parse(team.startsAt) > Date.now() && !cancelled;
  const participating = ["HOST", "HOLD", "PAID"].includes(team.participantStatus ?? "");
  switch (tab) {
    case "upcoming": return upcoming && participating;
    case "joined": return participating && !cancelled;
    case "unpaid": return team.participantStatus === "HOLD" && team.paymentStatus === "PENDING" && !cancelled;
    case "hosted": return team.isHost && !cancelled;
    case "review": return team.needsReview;
    case "completed": return status === "COMPLETED";
    case "cancelled": return cancelled;
    default: return false;
  }
}

function PlayerMyTeams() {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<PlayerTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<TabKey>("upcoming");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPlayerTeams("all", controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setTeams(result); setError(""); } })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải danh sách đội.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const counts = useMemo(() => {
    const result = {} as Record<TabKey, number>;
    for (const item of TABS) result[item.key] = teams.filter((team) => inTab(team, item.key)).length;
    return result;
  }, [teams]);

  const visible = useMemo(() => {
    const list = teams.filter((team) => inTab(team, tab));
    return tab === "upcoming"
      ? list.sort((first, second) => Date.parse(first.startsAt) - Date.parse(second.startsAt))
      : list.sort((first, second) => Date.parse(second.startsAt) - Date.parse(first.startsAt));
  }, [teams, tab]);

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-page-background">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col items-start gap-7 px-6 py-10 mobile:gap-5 mobile:px-4 mobile:pt-6 mobile:pb-24">
        <header className="flex w-full flex-wrap items-end gap-4">
          <div className="mr-auto flex flex-col items-start">
            <h1 className="grow shrink-0 basis-0 text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">
              Đội của tôi
            </h1>
            <p className="mt-2 grow shrink-0 basis-0 text-body font-body text-subtext-color">
              Lịch ra sân, đội bạn tổ chức và việc cần làm sau trận.
            </p>
          </div>
          <Button variant="primary" onClick={() => navigate("/tao-doi-1-thong-tin-doi")}>Tạo đội mới</Button>
        </header>

        <section className="flex w-full flex-col items-start gap-4">
          <nav className="flex w-full items-center gap-2 overflow-x-auto mobile:pb-2">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex h-9 flex-none cursor-pointer items-center rounded-md px-3 ${tab === item.key ? "bg-brand-600" : "border border-solid border-neutral-border bg-default-background"}`}
              >
                <span className={`text-caption-bold font-caption-bold ${tab === item.key ? "text-white" : "text-default-font"}`}>
                  {item.label} · {counts[item.key]}
                </span>
              </button>
            ))}
          </nav>
          <div className="flex w-full flex-wrap items-center gap-2">
            <span className="text-caption font-caption text-subtext-color">Đang xem:</span>
            <Badge variant="brand">{TABS.find((item) => item.key === tab)?.label}</Badge>
          </div>
        </section>

        {loading && <PlayerLoading />}
        {!loading && error && <PlayerError message={error} onRetry={retry} />}
        {!loading && !error && visible.length === 0 && (
          <PlayerEmpty>
            Chưa có đội nào trong mục này.{" "}
            <span className="cursor-pointer font-semibold text-brand-700" onClick={() => navigate("/kham-pha-doi")}>Khám phá đội</span>
          </PlayerEmpty>
        )}

        {!loading && !error && visible.map((team, index) => {
          const cancelled = ["CANCELLED", "CLOSED", "EXPIRED"].includes(team.status.toUpperCase());
          return (
            <article key={team.id} className="flex w-full flex-col items-start overflow-hidden rounded-xl border border-solid border-neutral-border bg-default-background">
              <div className="flex w-full items-center justify-between gap-3 bg-neutral-50 px-5 py-3 mobile:flex-wrap mobile:px-4">
                <span className="text-caption-bold font-caption-bold text-subtext-color">
                  {index === 0 && tab === "upcoming" ? "BUỔI CHƠI TIẾP THEO" : `ĐỘI · ${dateTimeLabel(team.startsAt)}`}
                </span>
                <Badge variant={cancelled ? "error" : team.status === "COMPLETED" ? "success" : team.status === "OPEN" ? "brand" : "warning"}>
                  {teamStatusLabel(team.status)}
                </Badge>
              </div>
              <div className="grid w-full grid-cols-[1fr_300px] items-stretch gap-6 px-6 py-6 mobile:grid-cols-1 mobile:gap-4 mobile:px-4 mobile:py-4">
                <div className="flex flex-col items-start gap-4">
                  <div className="flex w-full items-start gap-4">
                    <div className="flex h-14 w-14 flex-none items-center justify-center rounded-lg bg-brand-100">
                      <span className="text-body-bold font-body-bold text-brand-700">{sportInitials(team.sportName)}</span>
                    </div>
                    <div className="flex min-w-[0px] flex-col items-start gap-1">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={sportBadgeVariant(team.sportCode)}>{team.sportName}</Badge>
                        {team.isHost && <Badge variant="brand">Bạn tổ chức</Badge>}
                        {team.participantStatus === "WAITLISTED" && <Badge variant="warning">Danh sách chờ</Badge>}
                        {team.chatUnreadCount > 0 && <Badge variant="error">{team.chatUnreadCount} tin mới</Badge>}
                      </div>
                      <h2 className="text-heading-3 font-heading-3 text-default-font">
                        {team.sportName} · {team.venueName}
                      </h2>
                      <p className="text-body font-body text-subtext-color">
                        {dateTimeLabel(team.startsAt)} · {formatVietnamTime(team.startsAt)}–{formatVietnamTime(team.endsAt)}
                      </p>
                    </div>
                  </div>
                  <p className="text-body font-body text-subtext-color">
                    {team.venueName} · {team.areaName}, {team.city} · {team.courtName}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-caption font-caption text-subtext-color">
                      {team.activePlayers}/{team.maxPlayers} người · Cọc {moneyVnd(team.depositAmount)} · {team.paymentStatus === "PAID" ? "Đã thanh toán" : team.paymentStatus === "PENDING" ? "Đang chờ thanh toán" : "Chưa có giao dịch"}
                    </span>
                  </div>
                </div>
                <aside className="flex flex-col items-start gap-3 rounded-lg bg-neutral-50 px-4 py-4">
                  <span className="text-caption font-caption text-subtext-color">Tình trạng tham gia</span>
                  <span className="text-body-bold font-body-bold text-default-font">
                    {team.isHost ? "Đội trưởng" : team.participantStatus === "PAID" ? "Đã xác nhận" : team.participantStatus === "HOLD" ? "Đang giữ chỗ" : team.participantStatus === "WAITLISTED" ? `Danh sách chờ #${team.activePlayers + 1}` : teamStatusLabel(team.status)}
                  </span>
                  <div className="flex w-full flex-col items-start gap-2">
                    <Button className="h-10 w-full flex-none" variant="primary" onClick={() => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${team.id}`)}>
                      Xem chi tiết đội
                    </Button>
                    {["HOST", "HOLD", "PAID"].includes(team.participantStatus ?? "") && (
                      <Button className="h-10 w-full flex-none" variant="secondary" onClick={() => navigate(`/nguoi-choi/nhom-chat-doi?matchId=${team.id}`)}>
                        Nhóm chat đội{team.chatUnreadCount > 0 ? ` · ${team.chatUnreadCount} tin mới` : ""}
                      </Button>
                    )}
                    {team.isHost && (
                      <Button className="h-10 w-full flex-none" variant="secondary" onClick={() => navigate(`/nguoi-choi/quan-ly-doi?matchId=${team.id}`)}>
                        Quản lý đội
                      </Button>
                    )}
                    {team.needsReview && (
                      <Button className="h-10 w-full flex-none" variant="secondary" onClick={() => navigate("/nguoi-choi/danh-gia-nguoi-choi")}>
                        Đánh giá đồng đội
                      </Button>
                    )}
                    <Button className="h-10 w-full flex-none" variant="secondary" onClick={() => navigate("/nguoi-choi/giao-dich-cua-toi")}>
                      Lịch sử giao dịch
                    </Button>
                  </div>
                </aside>
              </div>
            </article>
          );
        })}

        <section className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl bg-neutral-900 px-6 py-5 text-white mobile:px-4">
          <div className="flex flex-col items-start gap-1">
            <h2 className="text-heading-3 font-heading-3 text-white">Lịch sử ghép trận của bạn</h2>
            <p className="text-body font-body text-neutral-300">
              Xem lại các trận đã tham gia, kết quả điểm danh và đánh giá đồng đội sau mỗi buổi chơi.
            </p>
          </div>
          <Button variant="inverse" onClick={() => navigate("/nguoi-choi/lich-su-ghep-tran")}>Xem lịch sử ghép trận</Button>
        </section>
      </main>
    </div>
  );
}

export default PlayerMyTeams;
