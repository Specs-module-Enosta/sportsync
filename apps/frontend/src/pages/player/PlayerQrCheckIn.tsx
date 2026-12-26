"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { formatVietnamDateTime, formatVietnamTime, validUuid } from "@/lib/matches-api";
import {
  attendanceStatusLabel, getPlayerTeam, getPlayerTeams, submitCheckin, teamStatusLabel,
  type PlayerTeam, type PlayerTeamDetail,
} from "@/lib/player-api";
import { PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

function PlayerQrCheckin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryMatchId = validUuid(searchParams.get("matchId")) ? searchParams.get("matchId") : null;
  const [teams, setTeams] = useState<PlayerTeam[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(queryMatchId);
  const [detail, setDetail] = useState<PlayerTeamDetail | null>(null);
  const [code, setCode] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(Boolean(queryMatchId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPlayerTeams("all", controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        const eligible = result.filter((team) =>
          ["HOLD", "PAID"].includes(team.participantStatus ?? "") &&
          !["CANCELLED", "CLOSED", "EXPIRED"].includes(team.status.toUpperCase()));
        setTeams(eligible);
        setSelectedId((current) => current ?? eligible[0]?.id ?? null);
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

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const myParticipant = useMemo(() => {
    if (!detail) return null;
    return detail.participants.find((item) => ["HOLD", "PAID"].includes(item.status.toUpperCase())) ?? null;
  }, [detail]);

  const alreadyCheckedIn = (myParticipant?.attendanceStatus ?? "").toUpperCase() === "PRESENT";
  const team = detail?.team ?? null;
  const open = team ? Date.parse(team.startsAt) - 3 * 60 * 60 * 1000 <= now : false;

  async function submit() {
    if (!selectedId || busy) return;
    const token = code.trim();
    if (token.length < 16) {
      setActionError("Hãy nhập mã điểm danh do đội trưởng cung cấp (tối thiểu 16 ký tự).");
      return;
    }
    setBusy(true);
    setActionError("");
    setSuccess("");
    try {
      await submitCheckin(selectedId, token);
      setSuccess("Điểm danh thành công! Trạng thái tham gia của bạn đã được cập nhật.");
      setCode("");
      setRevision((value) => value + 1);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Không thể điểm danh. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1024px] flex-col items-start gap-6 px-8 py-10 mobile:px-4 mobile:py-6">
        <div className="flex w-full flex-col items-start gap-2">
          <p className="w-full text-[14px] font-semibold leading-[20px] text-brand-700">BUỔI CHƠI CỦA BẠN</p>
          <h1 className="w-full text-[30px] font-bold leading-[36px] text-neutral-900 mobile:text-[24px] mobile:leading-[32px]">Điểm danh tại sân</h1>
          <p className="w-full max-w-[672px] text-[14px] leading-[24px] text-neutral-600">
            Nhập mã điểm danh của đội trưởng khi bạn đã có mặt tại địa điểm chơi.
          </p>
        </div>

        {error && <PlayerError message={error} onRetry={retry} />}
        {!error && !loading && teams.length === 0 && (
          <PlayerEmpty>
            Bạn chưa có đội nào đang tham gia.{" "}
            <span className="cursor-pointer font-semibold text-brand-700" onClick={() => navigate("/kham-pha-doi")}>Khám phá đội</span>
          </PlayerEmpty>
        )}
        {teams.length > 1 && (
          <div className="flex w-full flex-wrap items-center gap-2">
            <span className="text-caption font-caption text-subtext-color">Chọn đội:</span>
            {teams.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { setDetail(null); setDetailLoading(true); setSuccess(""); setActionError(""); setSelectedId(item.id); }}
                className={`rounded-full px-3 py-1 text-caption ${selectedId === item.id ? "bg-brand-600 font-caption-bold text-white" : "border border-solid border-neutral-border bg-white text-default-font"}`}
              >
                {item.sportName} · {formatVietnamDateTime(item.startsAt)}
              </button>
            ))}
          </div>
        )}
        {(loading || detailLoading) && !detail && <PlayerLoading />}

        {team && detail && (
          <>
            <section className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-solid border-neutral-200 bg-white px-6 py-5 mobile:items-start">
              <div className="flex flex-col items-start gap-1">
                <h2 className="text-heading-3 font-heading-3 text-neutral-900">{team.sportName} · {team.venueName}</h2>
                <p className="text-[13px] leading-[20px] text-neutral-600">
                  {formatVietnamDateTime(team.startsAt)} · {formatVietnamTime(team.startsAt)}–{formatVietnamTime(team.endsAt)}
                </p>
              </div>
              <span className={`rounded-lg px-3 py-2 text-[12px] font-semibold leading-[18px] ${alreadyCheckedIn ? "bg-success-50 text-success-800" : open ? "bg-brand-50 text-brand-700" : "bg-neutral-100 text-neutral-700"}`}>
                {alreadyCheckedIn ? "Đã điểm danh" : open ? "Đang diễn ra" : teamStatusLabel(team.status)}
              </span>
              <p className="grow shrink-0 basis-0 text-[13px] leading-[20px] text-neutral-700">
                {team.venueName} · {team.areaName}, {team.city} · {team.courtName}
              </p>
            </section>

            <section className="grid w-full grid-cols-[1.1fr_0.9fr] items-stretch gap-5 mobile:grid-cols-1">
              <div className="flex flex-col items-start gap-5 rounded-3xl border border-solid border-neutral-200 bg-white px-6 py-6">
                <div className="flex w-full flex-col items-start gap-1">
                  <h2 className="text-heading-3 font-heading-3 text-neutral-900">Nhập mã điểm danh</h2>
                  <p className="text-[13px] leading-[20px] text-neutral-600">
                    Mã do đội trưởng cung cấp trong trang Điểm danh thành viên. Mã được làm mới sau khoảng 15 phút.
                  </p>
                </div>
                <div className="flex min-h-[220px] w-full flex-none flex-col items-center justify-center gap-4 rounded-2xl bg-neutral-950 px-6 py-6">
                  <label htmlFor="checkin-code" className="text-[13px] font-medium leading-[20px] text-neutral-200">
                    Mã điểm danh
                  </label>
                  <input
                    id="checkin-code"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    placeholder="Dán mã tại đây"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={busy || alreadyCheckedIn}
                    className="w-full max-w-[420px] rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-center font-mono text-[13px] leading-[20px] text-[#d5f34a] outline-none placeholder:text-neutral-500 focus-visible:border-[#d5f34a] disabled:opacity-60"
                  />
                  {!open && !alreadyCheckedIn && (
                    <p className="text-center text-[12px] leading-[18px] text-neutral-400">
                      Có thể điểm danh từ 3 giờ trước giờ bắt đầu. Mã sẽ dùng được khi gần đến giờ chơi.
                    </p>
                  )}
                </div>
                {success && <p role="status" className="w-full rounded-xl bg-success-50 px-4 py-3 text-[13px] leading-[20px] text-success-800">{success}</p>}
                {actionError && <p role="alert" className="w-full rounded-xl bg-error-50 px-4 py-3 text-[13px] leading-[20px] text-error-700">{actionError}</p>}
                {!alreadyCheckedIn ? (
                  <button
                    type="button"
                    disabled={busy || !code.trim()}
                    onClick={() => void submit()}
                    className="w-full rounded-xl bg-brand-700 px-5 py-3 text-center text-[14px] font-bold leading-[20px] text-white disabled:opacity-50"
                  >
                    {busy ? "Đang xác nhận…" : "Xác nhận điểm danh"}
                  </button>
                ) : (
                  <p role="status" className="w-full rounded-xl bg-success-50 px-4 py-3 text-center text-[14px] font-semibold text-success-800">
                    Bạn đã điểm danh lúc {formatVietnamTime(myParticipant?.checkedAt)}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-start gap-5 rounded-3xl bg-neutral-950 px-6 py-6 text-white">
                <div className="flex w-full flex-col items-start gap-1">
                  <p className="text-[13px] font-medium leading-[20px] text-neutral-300">Trạng thái tham gia</p>
                  <h2 className="text-[22px] font-bold leading-[30px] text-white">
                    {attendanceStatusLabel(myParticipant?.attendanceStatus)}
                  </h2>
                </div>
                <div className="flex w-full flex-col items-start gap-3 border-t border-solid border-neutral-700 pt-4">
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="text-[13px] leading-[20px] text-neutral-300">Đội trưởng</span>
                    <span className="text-[13px] font-semibold leading-[20px] text-white">{team.hostName}</span>
                  </div>
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="text-[13px] leading-[20px] text-neutral-300">Khung giờ</span>
                    <span className="text-[13px] font-semibold leading-[20px] text-white">
                      {formatVietnamTime(team.startsAt)}–{formatVietnamTime(team.endsAt)}
                    </span>
                  </div>
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="text-[13px] leading-[20px] text-neutral-300">Hạn chốt đội</span>
                    <span className="text-[13px] font-semibold leading-[20px] text-white">{formatVietnamDateTime(team.cutoffAt)}</span>
                  </div>
                </div>
                <div className="flex w-full flex-col items-start gap-2 rounded-xl bg-neutral-900 px-4 py-4">
                  <p className="text-[13px] font-semibold leading-[20px] text-white">Trước khi điểm danh</p>
                  <p className="text-[13px] leading-[20px] text-neutral-300">
                    Nhập đúng mã đội trưởng gửi và giữ màn hình sáng cho đến khi xác nhận xong.
                  </p>
                </div>
                <span className="cursor-pointer text-[13px] font-semibold leading-[20px] text-[#d5f34a] hover:underline" onClick={() => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${team.id}`)}>
                  Quay lại chi tiết đội
                </span>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default PlayerQrCheckin;
