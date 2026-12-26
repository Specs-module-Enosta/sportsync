"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { formatVietnamDateTime, formatVietnamTime, validUuid } from "@/lib/matches-api";
import {
  attendanceStatusLabel, getCheckinToken, getPlayerTeam, getPlayerTeams, teamStatusLabel,
  type PlayerTeam, type PlayerTeamDetail,
} from "@/lib/player-api";
import { PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

function countdown(expiresAt: string | null, now: number): string {
  if (!expiresAt) return "--:--";
  const remaining = Math.max(0, Math.floor((Date.parse(expiresAt) - now) / 1000));
  const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function TeamCaptainCheckInQrCode() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryMatchId = validUuid(searchParams.get("matchId")) ? searchParams.get("matchId") : null;
  const [hostedTeams, setHostedTeams] = useState<PlayerTeam[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(queryMatchId);
  const [detail, setDetail] = useState<PlayerTeamDetail | null>(null);
  const [token, setToken] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [tokenLoading, setTokenLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const [tokenRevision, setTokenRevision] = useState(0);
  const copiedTimer = useRef<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getPlayerTeams("all", controller.signal)
      .then((teams) => {
        if (controller.signal.aborted) return;
        const hosted = teams.filter((team) => team.isHost && !["COMPLETED", "CANCELLED", "EXPIRED"].includes(team.status.toUpperCase()));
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
      });
    return () => controller.abort();
  }, [selectedId, revision]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    getCheckinToken(selectedId, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setToken(result.token);
        setExpiresAt(result.expiresAt);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setToken("");
        setExpiresAt(null);
        setError(cause instanceof Error ? cause.message : "Không thể tạo mã điểm danh.");
      })
      .finally(() => { if (!controller.signal.aborted) setTokenLoading(false); });
    return () => controller.abort();
  }, [selectedId, tokenRevision]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!(expiresAt && Date.parse(expiresAt) <= now && !tokenLoading && selectedId)) return;
    const timer = window.setTimeout(() => {
      setTokenLoading(true);
      setTokenRevision((value) => value + 1);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [expiresAt, now, tokenLoading, selectedId]);

  useEffect(() => () => {
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
  }, []);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const refreshTimer = useCallback(() => {
    setNow(Date.now());
    setRevision((value) => value + 1);
  }, []);

  const participants = useMemo(() => detail?.participants ?? [], [detail]);
  const activeMembers = useMemo(() =>
    participants.filter((item) => ["PAID", "HOLD"].includes(item.status.toUpperCase())),
  [participants]);
  const presentCount = activeMembers.filter((item) => item.attendanceStatus === "PRESENT").length;
  const absentCount = activeMembers.filter((item) => ["ABSENT", "LATE"].includes((item.attendanceStatus ?? "").toUpperCase())).length;
  const notCheckedCount = Math.max(0, activeMembers.length - presentCount - absentCount);

  async function copyToken() {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      setNotice("Đã sao chép mã điểm danh.");
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setNotice(""), 2500);
    } catch {
      setNotice("Không thể sao chép tự động. Hãy chọn và sao chép mã bên dưới.");
    }
  }

  if (loading && hostedTeams.length === 0) {
    return (
      <div className="flex min-h-full w-full flex-col items-start bg-neutral-50">
        <AppHeader mode="player" />
        <main className="mx-auto w-full max-w-[1120px] px-8 py-8 mobile:px-4"><PlayerLoading /></main>
      </div>
    );
  }

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col items-start gap-6 px-8 py-8 mobile:px-4 mobile:py-5">
        <div className="flex w-full flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col items-start gap-1.5">
            <span className="cursor-pointer text-caption font-caption text-subtext-color" onClick={() => navigate("/nguoi-choi/doi-cua-toi")}>
              Về danh sách đội của tôi
            </span>
            <span className="text-caption-bold font-caption-bold text-brand-700">ĐỘI BẠN ĐÃ TẠO</span>
            <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">Điểm danh thành viên</h1>
            <p className="text-body font-body text-subtext-color">Theo dõi người chơi có mặt và hỗ trợ mọi người vào sân đúng giờ.</p>
          </div>
        </div>

        {error && <PlayerError message={error} onRetry={retry} />}
        {!error && !loading && hostedTeams.length === 0 && (
          <PlayerEmpty>
            Bạn chưa có đội nào đang mở.{" "}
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
                onClick={() => { setDetail(null); setTokenLoading(true); setSelectedId(team.id); }}
                className={`rounded-full px-3 py-1 text-caption ${selectedId === team.id ? "bg-brand-600 font-caption-bold text-white" : "border border-solid border-neutral-border bg-white text-default-font"}`}
              >
                {team.sportName} · {formatVietnamDateTime(team.startsAt)}
              </button>
            ))}
          </div>
        )}

        {detail && (
          <section className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-solid border-neutral-200 bg-white px-6 py-5 mobile:items-start">
            <div className="flex flex-col items-start gap-1">
              <div className="flex flex-wrap gap-2">
                <Badge variant="brand">{detail.team.sportName}</Badge>
                <Badge variant={detail.team.status.toUpperCase() === "OPEN" ? "success" : "warning"}>{teamStatusLabel(detail.team.status)}</Badge>
              </div>
              <h2 className="text-heading-3 font-heading-3 text-neutral-900">{detail.team.sportName} · {detail.team.venueName}</h2>
              <p className="text-[13px] leading-[20px] text-neutral-600">
                {formatVietnamDateTime(detail.team.startsAt)} · {formatVietnamTime(detail.team.startsAt)}–{formatVietnamTime(detail.team.endsAt)}
              </p>
            </div>
            <div className="flex flex-col items-start gap-1">
              <span className="text-caption font-caption text-subtext-color">Số người tham gia</span>
              <span className="text-body-bold font-body-bold text-neutral-900">{activeMembers.length} / {detail.team.maxPlayers} người</span>
            </div>
            <p className="text-[13px] leading-[20px] text-neutral-700">
              {detail.team.venueName} · {detail.team.areaName}, {detail.team.city} · {detail.team.courtName}
            </p>
          </section>
        )}

        {detail && (
          <section className="grid w-full grid-cols-[1.1fr_0.9fr] items-stretch gap-5 mobile:grid-cols-1">
            <div className="flex flex-col items-start gap-5 rounded-3xl bg-neutral-950 px-6 py-6 text-white">
              <div className="flex w-full flex-wrap items-end justify-between gap-3">
                <div className="flex flex-col items-start gap-1">
                  <h2 className="text-heading-3 font-heading-3 text-white">Mã điểm danh</h2>
                  <p className="text-[13px] leading-[20px] text-neutral-300">
                    Thành viên nhập mã này (hoặc mở trang Điểm danh QR) để xác nhận có mặt.
                  </p>
                </div>
                <Badge variant="success">{detail.team.isHost ? "Đội trưởng" : "Thành viên"}</Badge>
              </div>
              <div className="flex min-h-[180px] w-full flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-neutral-700 bg-neutral-900 px-5 py-6">
                {tokenLoading && !token && <span role="status" className="text-[13px] text-neutral-300">Đang tạo mã…</span>}
                {!tokenLoading && !token && <span className="text-center text-[13px] text-neutral-300">Chưa thể tạo mã điểm danh. Hãy bấm làm mới.</span>}
                {token && (
                  <>
                    <code data-testid="checkin-token" className="select-all break-all text-center font-mono text-[16px] font-bold leading-[26px] tracking-wide text-[#d5f34a]">
                      {token}
                    </code>
                    <p className="text-center text-[12px] leading-[18px] text-neutral-400">
                      Mã chỉ dùng cho đội này và hết hạn sau ít phút.
                    </p>
                  </>
                )}
              </div>
              <div className="flex w-full items-center justify-between rounded-xl bg-neutral-900 px-4 py-3">
                <span className="text-[14px] font-semibold leading-[20px] text-neutral-100">Mã sẽ làm mới sau</span>
                <span className="text-[14px] font-bold leading-[20px] text-[#d5f34a]">{countdown(expiresAt, now)}</span>
              </div>
              <div className="flex w-full flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void copyToken()}
                  disabled={!token}
                  className="flex-1 rounded-xl bg-brand-600 px-5 py-3 text-center text-[14px] font-semibold text-white disabled:opacity-50"
                >
                  Sao chép mã
                </button>
                <button
                  type="button"
                  onClick={() => { setTokenLoading(true); setTokenRevision((value) => value + 1); }}
                  disabled={tokenLoading}
                  className="flex-1 rounded-xl border border-neutral-600 px-5 py-3 text-center text-[14px] font-semibold text-white disabled:opacity-50"
                >
                  Làm mới mã
                </button>
              </div>
              <p className="w-full text-[12px] leading-[18px] text-neutral-400">
                Giữ màn hình này sáng để thành viên nhập mã nhanh chóng.
              </p>
              {notice && <p role="status" className="w-full rounded-lg bg-neutral-900 px-3 py-2 text-[13px] text-[#d5f34a]">{notice}</p>}
            </div>

            <div className="flex flex-col items-start gap-5 rounded-3xl border border-solid border-neutral-200 bg-white px-6 py-6">
              <div className="flex w-full flex-wrap items-end justify-between gap-3">
                <div className="flex flex-col items-start gap-1">
                  <h2 className="text-heading-3 font-heading-3 text-neutral-900">Danh sách điểm danh</h2>
                  <p className="text-[13px] leading-[20px] text-neutral-600">Trạng thái của các thành viên trong đội.</p>
                </div>
                <button type="button" onClick={refreshTimer} className="text-[13px] font-semibold text-neutral-700 underline">
                  Làm mới ({activeMembers.length} thành viên)
                </button>
              </div>
              <div className="grid w-full grid-cols-3 items-stretch gap-3 mobile:grid-cols-1">
                <div className="flex flex-col items-start gap-1 rounded-xl bg-success-50 px-4 py-4">
                  <span className="text-[24px] font-bold leading-[32px] text-success-800">{presentCount}</span>
                  <span className="text-[12px] font-medium leading-[18px] text-success-800">Đã có mặt</span>
                </div>
                <div className="flex flex-col items-start gap-1 rounded-xl bg-warning-50 px-4 py-4">
                  <span className="text-[24px] font-bold leading-[32px] text-warning-800">{absentCount}</span>
                  <span className="text-[12px] font-medium leading-[18px] text-warning-800">Vắng / muộn</span>
                </div>
                <div className="flex flex-col items-start gap-1 rounded-xl bg-neutral-100 px-4 py-4">
                  <span className="text-[24px] font-bold leading-[32px] text-neutral-800">{notCheckedCount}</span>
                  <span className="text-[12px] font-medium leading-[18px] text-neutral-700">Chưa điểm danh</span>
                </div>
              </div>
              <div className="flex w-full flex-col">
                {activeMembers.length === 0 && <p className="py-4 text-[13px] text-neutral-600">Chưa có thành viên nào trong đội.</p>}
                {activeMembers.map((member) => {
                  const present = member.attendanceStatus === "PRESENT";
                  return (
                    <div key={member.id} className="flex w-full items-center gap-3 border-b border-solid border-neutral-200 py-3">
                      <Avatar size="medium" />
                      <div className="flex grow shrink-0 basis-0 flex-col items-start">
                        <span className="text-body-bold font-body-bold text-default-font">{member.displayName}</span>
                        <span className="text-caption font-caption text-subtext-color">
                          {present && member.checkedAt ? `Có mặt lúc ${formatVietnamTime(member.checkedAt)}` : attendanceStatusLabel(member.attendanceStatus)}
                        </span>
                      </div>
                      <Badge variant={present ? "success" : "neutral"}>{attendanceStatusLabel(member.attendanceStatus)}</Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default TeamCaptainCheckInQrCode;
