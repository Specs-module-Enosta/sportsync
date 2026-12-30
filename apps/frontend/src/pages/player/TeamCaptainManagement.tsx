"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { formatVietnamDateTime, formatVietnamTime, validUuid } from "@/lib/matches-api";
import {
  getPlayerTeam, getPlayerTeams, participantStatusLabel, teamStatusLabel,
  type PlayerTeam, type PlayerTeamDetail,
} from "@/lib/player-api";
import { moneyVnd, PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

function TeamCaptainManagement() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryMatchId = validUuid(searchParams.get("matchId")) ? searchParams.get("matchId") : null;
  const [hostedTeams, setHostedTeams] = useState<PlayerTeam[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(queryMatchId);
  const [detail, setDetail] = useState<PlayerTeamDetail | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(Boolean(queryMatchId));
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPlayerTeams("all", controller.signal)
      .then((teams) => {
        if (controller.signal.aborted) return;
        const hosted = teams.filter((team) => team.isHost);
        setHostedTeams(hosted);
        setError("");
        setSelectedId((current) => current ?? hosted.find((team) => team.status !== "CANCELLED")?.id ?? hosted[0]?.id ?? null);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải danh sách đội.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadingList(false); });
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
      .finally(() => { if (!controller.signal.aborted) setLoadingDetail(false); });
    return () => controller.abort();
  }, [selectedId, revision]);

  const retry = useCallback(() => {
    setLoadingList(true);
    if (selectedId) setLoadingDetail(true);
    setError("");
    setRevision((value) => value + 1);
  }, [selectedId]);

  const activeParticipants = useMemo(() =>
    detail?.participants.filter((item) => ["PAID", "HOLD"].includes(item.status.toUpperCase())) ?? [],
  [detail]);

  if (loadingList && hostedTeams.length === 0) {
    return (
      <div className="flex min-h-full w-full flex-col items-start bg-neutral-50">
        <AppHeader mode="player" />
        <main className="mx-auto w-full max-w-[1280px] px-8 py-7 mobile:px-4"><PlayerLoading /></main>
      </div>
    );
  }

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-5 px-8 pb-28 pt-7 mobile:px-4 mobile:py-5">
        {error && <PlayerError message={error} onRetry={retry} />}
        {!error && hostedTeams.length === 0 && (
          <PlayerEmpty>
            Bạn chưa tạo đội nào.{" "}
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
                onClick={() => { setLoadingDetail(true); setSelectedId(team.id); }}
                className={`rounded-full px-3 py-1 text-caption ${selectedId === team.id ? "bg-brand-600 font-caption-bold text-white" : "border border-solid border-neutral-border bg-white text-default-font"}`}
              >
                {team.sportName} · {formatVietnamDateTime(team.startsAt)}
              </button>
            ))}
          </div>
        )}
        {loadingDetail && !detail && <PlayerLoading />}
        {!loadingDetail && !detail && hostedTeams.length > 0 && !error && (
          <PlayerEmpty>Chọn một đội để xem chi tiết quản lý.</PlayerEmpty>
        )}
        {detail && (
          <div className="grid w-full grid-cols-[1fr_380px] items-start gap-6 mobile:grid-cols-1">
            <section className="flex flex-col items-start gap-5">
              <div className="relative flex h-64 w-full flex-none items-end overflow-hidden rounded-3xl bg-gradient-to-br from-cyan-950 via-blue-900 to-teal-800 px-7 py-7 mobile:h-48 mobile:px-5 mobile:py-5">
                <div className="absolute inset-5 flex items-start rounded-2xl border border-white/25" />
                <div className="absolute inset-y-5 left-1/2 flex w-px flex-none items-start bg-white/20" />
                <span className="relative text-[48px] font-bold leading-[48px] text-white mobile:text-[36px] mobile:leading-[40px]">
                  {detail.team.sportName}
                </span>
                <span className="absolute right-5 top-5 rounded-lg bg-white px-3 py-1.5 text-[12px] font-semibold leading-[16px] text-neutral-900">
                  Còn {Math.max(0, detail.team.maxPlayers - activeParticipants.length)} chỗ
                </span>
              </div>
              <Badge variant={detail.team.isHost ? "brand" : "neutral"}>{teamStatusLabel(detail.team.status)}</Badge>
              <div className="flex w-full flex-col items-start gap-2">
                <h1 className="w-full text-[30px] font-bold leading-[36px] text-neutral-900 mobile:text-[24px] mobile:leading-[32px]">
                  {detail.team.sportName} · {detail.team.venueName}
                </h1>
                <p className="w-full text-[14px] leading-[20px] text-neutral-700">
                  {formatVietnamDateTime(detail.team.startsAt)} · {formatVietnamTime(detail.team.startsAt)}–{formatVietnamTime(detail.team.endsAt)} · {detail.team.venueName}, {detail.team.areaName}
                </p>
                <p className="w-full text-[14px] leading-[20px] text-neutral-700">
                  {detail.team.minPlayers}–{detail.team.maxPlayers} người · {activeParticipants.length}/{detail.team.maxPlayers} đã tham gia · Hạn chốt {formatVietnamDateTime(detail.team.cutoffAt)}
                </p>
              </div>
              <div className="flex w-full items-center gap-3 rounded-2xl border border-solid border-neutral-200 bg-white px-4 py-4">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-brand-100 text-[14px] font-semibold leading-[21px] text-brand-700">
                  {(detail.team.hostName || "?").slice(0, 1).toUpperCase()}
                </span>
                <div className="flex flex-col items-start gap-1">
                  <p className="w-full text-[14px] font-semibold leading-[21px] text-neutral-900">{detail.team.hostName} · Đội trưởng</p>
                  <p className="w-full text-[14px] leading-[20px] text-neutral-600">Đội trưởng là quyền theo từng đội, không phải role riêng</p>
                </div>
              </div>
              <section className="flex w-full flex-col items-start gap-3 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-4">
                <div className="flex w-full items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-brand-100 text-[14px] leading-[20px] text-brand-700">
                      💬
                    </span>
                    <h2 className="text-[15px] font-semibold leading-[22px] text-neutral-900">Nhóm chat đội</h2>
                  </div>
                  {detail.chat && detail.chat.unreadCount > 0 && (
                    <Badge variant="error">{detail.chat.unreadCount} tin mới</Badge>
                  )}
                </div>
                {detail.chat?.lastMessage ? (
                  <div className="flex w-full flex-col items-start gap-1">
                    <p className="line-clamp-2 w-full text-[14px] leading-[20px] text-neutral-700">
                      <span className="font-semibold text-neutral-900">{detail.chat.lastMessage.senderName}: </span>
                      {detail.chat.lastMessage.body}
                    </p>
                    <span className="text-[12px] leading-[16px] text-neutral-500">
                      {formatVietnamDateTime(detail.chat.lastMessage.createdAt)}
                    </span>
                  </div>
                ) : (
                  <p className="w-full text-[14px] leading-[20px] text-neutral-600">
                    Chưa có tin nhắn. Mở nhóm chat để bắt đầu trò chuyện với đội.
                  </p>
                )}
                <Button
                  className="h-9 w-full flex-none"
                  variant="secondary"
                  onClick={() => navigate(`/nguoi-choi/nhom-chat-doi?matchId=${detail.team.id}`)}
                >
                  Mở nhóm chat đội
                </Button>
              </section>
              <section className="flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5">
                <div className="flex w-full items-center justify-between">
                  <h2 className="text-[18px] font-semibold leading-[28px] text-neutral-900">Người tham gia · {activeParticipants.length}/{detail.team.maxPlayers}</h2>
                  <span className="text-[14px] font-medium leading-[20px] text-brand-700">Còn {Math.max(0, detail.team.maxPlayers - activeParticipants.length)} chỗ</span>
                </div>
                <div className="flex w-full flex-wrap items-stretch gap-3">
                  {activeParticipants.length === 0 && <span className="text-[14px] text-neutral-600">Chưa có thành viên nào.</span>}
                  {activeParticipants.map((member) => (
                    <span key={member.id} className="rounded-full bg-brand-50 px-3 py-2 text-[14px] leading-[20px] text-neutral-800">
                      {member.displayName} · {participantStatusLabel(member.status)}
                    </span>
                  ))}
                </div>
              </section>
              <section className="flex w-full flex-col items-start gap-3 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5">
                <h2 className="w-full text-[18px] font-semibold leading-[28px] text-neutral-900">Địa điểm</h2>
                <p className="w-full text-[14px] leading-[20px] text-neutral-700">
                  {detail.team.venueName} · {detail.team.areaName}, {detail.team.city} · {detail.team.courtName}
                </p>
                {detail.team.status === "CANCELLED" && detail.team.cancelReason && (
                  <p className="w-full rounded-xl bg-error-50 p-3 text-[12px] leading-[20px] text-error-700">
                    Đội đã hủy: {detail.team.cancelReason}
                  </p>
                )}
              </section>
            </section>
            <aside className="flex flex-col items-start gap-4">
              <section className="flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5">
                <div className="flex w-full items-end justify-between">
                  <div className="flex items-start">
                    <p className="self-stretch text-[30px] font-bold leading-[36px] text-neutral-900">{moneyVnd(detail.team.courtPrice)}</p>
                    <p className="self-stretch text-[14px] leading-[20px] text-neutral-600">&nbsp;giá sân</p>
                  </div>
                  <span className="text-[14px] font-medium leading-[20px] text-brand-700">{detail.team.maxPlayers} chỗ</span>
                </div>
                <div className="flex h-2 w-full flex-none items-start rounded-full bg-neutral-100">
                  <div className="flex h-2 items-start rounded-full bg-brand-600" style={{ width: `${Math.min(100, Math.round((activeParticipants.length / Math.max(1, detail.team.maxPlayers)) * 100))}%` }} />
                </div>
                <div className="flex w-full items-start justify-between text-sm">
                  <span className="self-stretch text-[14px] leading-[20px] text-neutral-600">Đã đăng ký</span>
                  <span className="self-stretch text-[14px] font-semibold leading-[21px] text-neutral-900">{activeParticipants.length}/{detail.team.maxPlayers} người</span>
                </div>
                <p className="w-full rounded-xl bg-neutral-50 p-3 text-[12px] leading-[20px] text-neutral-700">
                  Tiền cọc mỗi người: {moneyVnd(detail.team.depositAmount)}. Chi phí cuối cùng tùy số người tham gia và quyết toán của đội trưởng.
                </p>
              </section>
              <div className="flex w-full flex-col items-start gap-3 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5">
                <p className="w-full text-[14px] font-medium leading-[20px] text-neutral-800">
                  {formatVietnamDateTime(detail.team.startsAt)} · {formatVietnamTime(detail.team.startsAt)}–{formatVietnamTime(detail.team.endsAt)}
                </p>
                <Button className="h-10 w-full flex-none" onClick={() => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${detail.team.id}`)}>
                  Mở chi tiết đội
                </Button>
                <p className="w-full text-[12px] leading-[20px] text-neutral-600">
                  Các thao tác quản lý bên dưới dùng dữ liệu thật của đội này.
                </p>
              </div>
              <section className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5">
                <h2 className="w-full text-heading-3 font-heading-3 text-default-font">Thao tác quản lý</h2>
                <Button className="h-10 w-full flex-none" variant="secondary" onClick={() => navigate(`/nguoi-choi/danh-sach-cho-rut-lui?matchId=${detail.team.id}`)}>
                  Danh sách chờ và rút lui
                </Button>
                <Button className="h-10 w-full flex-none" variant="secondary" onClick={() => navigate(`/nguoi-choi/ma-qr-diem-danh?matchId=${detail.team.id}`)}>
                  Mã điểm danh
                </Button>
                <Button className="h-10 w-full flex-none" variant="secondary" onClick={() => navigate(`/nguoi-choi/dang-tim-nguoi-gap-sos?matchId=${detail.team.id}`)}>
                  Tìm người gấp SOS
                </Button>
                <Button className="h-10 w-full flex-none" variant="secondary" onClick={() => navigate(`/nguoi-choi/trang-thai-hoan-tien?matchId=${detail.team.id}`)}>
                  Theo dõi hoàn tiền
                </Button>
              </section>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

export default TeamCaptainManagement;
