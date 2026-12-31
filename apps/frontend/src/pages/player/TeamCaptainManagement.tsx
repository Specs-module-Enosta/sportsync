"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { cancelMatch, formatVietnamDateTime, formatVietnamTime, validUuid } from "@/lib/matches-api";
import { getPublicVenueDetails, todayVietnamVenueDate } from "@/lib/public-venues-api";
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
  const [cancelReason, setCancelReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const reasonInputRef = useRef<HTMLTextAreaElement>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelNotice, setCancelNotice] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [venueImage, setVenueImage] = useState<{ venueId: string; url: string | null } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, []);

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

  useEffect(() => {
    const venueId = detail?.team.venueId;
    if (!venueId) return;
    const controller = new AbortController();
    getPublicVenueDetails(venueId, todayVietnamVenueDate(), controller.signal)
      .then((venue) => {
        if (!controller.signal.aborted) setVenueImage({ venueId, url: venue.imageUrl });
      })
      .catch(() => {
        if (!controller.signal.aborted) setVenueImage({ venueId, url: null });
      });
    return () => controller.abort();
  }, [detail?.team.venueId]);

  const retry = useCallback(() => {
    setLoadingList(true);
    if (selectedId) setLoadingDetail(true);
    setError("");
    setRevision((value) => value + 1);
  }, [selectedId]);

  const activeParticipants = useMemo(() =>
    detail?.participants.filter((item) => ["PAID", "HOLD"].includes(item.status.toUpperCase())) ?? [],
  [detail]);
  const canCancel = detail?.team.id === selectedId && detail.team.isHost &&
    ["DRAFT", "OPEN"].includes(detail.team.status.toUpperCase()) &&
    Date.parse(detail.team.cutoffAt) > now;

  async function cancelTeam() {
    if (!detail || !canCancel || cancelBusy) return;
    if (Date.parse(detail.team.cutoffAt) <= Date.now()) {
      setCancelError("Đã qua hạn hủy đội. Hãy cập nhật trạng thái.");
      return;
    }
    const reason = cancelReason.trim();
    if (!reason || reason.length < 3 || reason.length > 255) {
      setCancelError("");
      setReasonError(!reason ? "Vui lòng nhập lý do hủy đội." :
        reason.length < 3 ? "Lý do hủy phải có ít nhất 3 ký tự." : "Lý do hủy không được quá 255 ký tự.");
      reasonInputRef.current?.focus();
      return;
    }
    setReasonError("");
    if (!window.confirm("Xác nhận hủy toàn bộ đội? Máy chủ sẽ xử lý hoàn tiền cho các khoản đã thanh toán.")) return;
    setCancelBusy(true);
    setCancelError("");
    setCancelNotice("");
    try {
      const result = await cancelMatch(detail.team.id, reason);
      setDetail((current) => current?.team.id === detail.team.id
        ? { ...current, team: { ...current.team, status: result.status, cancelReason: reason } } : current);
      setCancelReason("");
      setReasonError("");
      setCancelNotice("Đã hủy đội. Trạng thái hoàn tiền sẽ được cập nhật từ hệ thống.");
      setRevision((value) => value + 1);
    } catch (cause) {
      setCancelError(cause instanceof Error ? cause.message : "Không thể hủy đội.");
    } finally {
      setCancelBusy(false);
    }
  }

  if (loadingList && hostedTeams.length === 0) {
    return (
      <div className="flex min-h-full w-full flex-col bg-page-background">
        <AppHeader mode="player" />
        <main className="mx-auto w-full max-w-[1120px] px-6 py-10 mobile:px-4"><PlayerLoading /></main>
      </div>
    );
  }

  return (
    <div className="flex min-h-full w-full flex-col bg-page-background">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col items-start gap-6 px-6 py-10 mobile:gap-5 mobile:px-4 mobile:pt-6 mobile:pb-24">
        <header className="flex w-full flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-caption font-caption text-subtext-color">Đội của tôi / Quản lý đội</p>
            <h1 className="mt-2 text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">Quản lý đội</h1>
            <p className="mt-2 text-body font-body text-subtext-color">Theo dõi thành viên, lịch chơi và các công việc của đội trưởng.</p>
          </div>
          <Button variant="secondary" onClick={() => navigate("/nguoi-choi/doi-cua-toi")}>Về Đội của tôi</Button>
        </header>
        {error && <PlayerError message={error} onRetry={retry} />}
        {cancelError && <p role="alert" className="w-full rounded-xl border border-error-100 bg-error-50 p-4 text-body text-error-700">{cancelError}</p>}
        {cancelNotice && <p role="status" className="w-full rounded-xl border border-success-100 bg-success-50 p-4 text-body text-success-800">{cancelNotice}</p>}
        {!error && hostedTeams.length === 0 && (
          <PlayerEmpty>
            Bạn chưa tạo đội nào.{" "}
            <button type="button" className="font-semibold text-brand-700 underline" onClick={() => navigate("/tao-doi-1-thong-tin-doi")}>Tạo đội mới</button>
          </PlayerEmpty>
        )}
        {hostedTeams.length > 1 && (
          <section className="flex w-full flex-col gap-3 rounded-2xl border border-neutral-border bg-white p-5 shadow-sm mobile:p-4">
            <h2 className="text-body-bold font-body-bold text-default-font">Đội bạn tổ chức</h2>
            <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Chọn đội để quản lý">
              {hostedTeams.map((team) => (
                <button
                  key={team.id}
                  type="button"
                  aria-pressed={selectedId === team.id}
                  onClick={() => { setLoadingDetail(true); setDetail(null); setSelectedId(team.id); setCancelReason(""); setReasonError(""); setCancelError(""); setCancelNotice(""); }}
                  className={`rounded-full border px-4 py-2 text-caption-bold font-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                    selectedId === team.id ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-border bg-white text-default-font hover:border-brand-300"
                  }`}
                >
                  {team.sportName} · {formatVietnamDateTime(team.startsAt)}
                </button>
              ))}
            </div>
          </section>
        )}
        {loadingDetail && !detail && <PlayerLoading />}
        {!loadingDetail && !detail && hostedTeams.length > 0 && !error && (
          <PlayerEmpty>Chọn một đội để xem chi tiết quản lý.</PlayerEmpty>
        )}
        {detail?.team.id === selectedId && (
          <div className="flex w-full flex-col gap-6">
            <section className="relative flex min-h-[280px] w-full flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br from-cyan-950 via-blue-900 to-teal-800 p-7 text-white mobile:min-h-[240px] mobile:p-5">
              {venueImage?.venueId === detail.team.venueId && venueImage.url && (
                <img
                  src={venueImage.url}
                  alt={`Sân ${detail.team.venueName}`}
                  className="absolute inset-0 h-full w-full object-cover"
                  onError={() => setVenueImage({ venueId: detail.team.venueId, url: null })}
                />
              )}
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-neutral-900/90 via-neutral-900/40 to-neutral-900/15" />
              <div className="relative flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white px-3 py-1 text-caption-bold font-caption-bold text-default-font">{teamStatusLabel(detail.team.status)}</span>
                <span className="rounded-full bg-white/20 px-3 py-1 text-caption-bold font-caption-bold text-white">
                  {activeParticipants.length}/{detail.team.maxPlayers} người · còn {Math.max(0, detail.team.maxPlayers - activeParticipants.length)} chỗ
                </span>
              </div>
              <h2 className="relative mt-4 text-[32px] font-bold leading-tight mobile:text-[26px]">{detail.team.sportName} · {detail.team.venueName}</h2>
              <p className="relative mt-2 text-body font-body text-white/90">
                {formatVietnamDateTime(detail.team.startsAt)} · {formatVietnamTime(detail.team.startsAt)}–{formatVietnamTime(detail.team.endsAt)} · {detail.team.areaName}, {detail.team.city}
              </p>
            </section>
            <div className="grid w-full grid-cols-[minmax(0,1fr)_320px] items-start gap-6 max-lg:grid-cols-1">
              <div className="flex min-w-0 flex-col gap-5">
                <section className="grid w-full grid-cols-3 gap-3 mobile:grid-cols-1">
                  <div className="rounded-xl border border-neutral-border bg-white p-4">
                    <p className="text-caption text-subtext-color">Người tham gia</p>
                    <p className="mt-1 text-heading-3 font-heading-3 text-default-font">{activeParticipants.length}/{detail.team.maxPlayers}</p>
                  </div>
                  <div className="rounded-xl border border-neutral-border bg-white p-4">
                    <p className="text-caption text-subtext-color">Hạn chốt đội</p>
                    <p className="mt-1 text-body-bold font-body-bold text-default-font">{formatVietnamDateTime(detail.team.cutoffAt)}</p>
                  </div>
                  <div className="rounded-xl border border-neutral-border bg-white p-4">
                    <p className="text-caption text-subtext-color">Tiền cọc / người</p>
                    <p className="mt-1 text-heading-3 font-heading-3 text-default-font">{moneyVnd(detail.team.depositAmount)}</p>
                  </div>
                </section>
                <section className="flex w-full flex-col gap-4 rounded-2xl border border-neutral-border bg-white p-5 mobile:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-heading-3 font-heading-3 text-default-font">Thành viên đội</h2>
                    <span className="text-caption text-brand-700">Còn {Math.max(0, detail.team.maxPlayers - activeParticipants.length)} chỗ</span>
                  </div>
                  {activeParticipants.length === 0 ? (
                    <p className="text-body text-subtext-color">Chưa có thành viên nào.</p>
                  ) : (
                    <ul className="flex w-full flex-wrap gap-2">
                      {activeParticipants.map((member) => (
                        <li key={member.id} className="rounded-full bg-brand-50 px-3 py-2 text-caption text-default-font">
                          {member.displayName} · {participantStatusLabel(member.status)}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section className="flex w-full flex-col gap-4 rounded-2xl border border-neutral-border bg-white p-5 mobile:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-heading-3 font-heading-3 text-default-font">Nhóm chat đội</h2>
                    {detail.chat && detail.chat.unreadCount > 0 && (
                      <Badge variant="error">{detail.chat.unreadCount} tin mới</Badge>
                    )}
                  </div>
                  {detail.chat?.lastMessage ? (
                    <p className="line-clamp-2 text-body text-default-font">
                      <span className="font-semibold">{detail.chat.lastMessage.senderName}: </span>
                      {detail.chat.lastMessage.body}
                    </p>
                  ) : (
                    <p className="text-body text-subtext-color">Chưa có tin nhắn. Mở nhóm chat để trao đổi với đội.</p>
                  )}
                  <Button variant="secondary" onClick={() => navigate(`/nguoi-choi/nhom-chat-doi?matchId=${detail.team.id}`)}>
                    Mở nhóm chat đội
                  </Button>
                </section>
                <section className="flex w-full flex-col gap-3 rounded-2xl border border-neutral-border bg-white p-5 mobile:p-4">
                  <h2 className="text-heading-3 font-heading-3 text-default-font">Địa điểm và chi phí</h2>
                  <p className="text-body text-default-font">{detail.team.venueName} · {detail.team.courtName} · {detail.team.areaName}, {detail.team.city}</p>
                  <p className="text-body text-subtext-color">Giá sân: {moneyVnd(detail.team.courtPrice)} · Cọc mỗi người: {moneyVnd(detail.team.depositAmount)}</p>
                  {detail.team.status === "CANCELLED" && detail.team.cancelReason && (
                    <p className="rounded-xl bg-error-50 p-3 text-caption text-error-700">Đội đã hủy: {detail.team.cancelReason}</p>
                  )}
                </section>
              </div>
              <aside className="flex min-w-0 flex-col gap-4">
                <section className="flex w-full flex-col gap-3 rounded-2xl border border-neutral-border bg-white p-5 mobile:p-4">
                  <h2 className="text-heading-3 font-heading-3 text-default-font">Thao tác đội trưởng</h2>
                  <Button className="w-full" onClick={() => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${detail.team.id}`)}>
                    Xem chi tiết đội
                  </Button>
                  <Button className="w-full" variant="secondary" onClick={() => navigate(`/nguoi-choi/danh-sach-cho-rut-lui?matchId=${detail.team.id}`)}>
                    Danh sách chờ và rút lui
                  </Button>
                  <Button className="w-full" variant="secondary" onClick={() => navigate(`/nguoi-choi/ma-qr-diem-danh?matchId=${detail.team.id}`)}>
                    Mã điểm danh
                  </Button>
                  <Button className="w-full" variant="secondary" onClick={() => navigate(`/nguoi-choi/dang-tim-nguoi-gap-sos?matchId=${detail.team.id}`)}>
                    Tìm người gấp SOS
                  </Button>
                  <Button className="w-full" variant="secondary" onClick={() => navigate(`/nguoi-choi/trang-thai-hoan-tien?matchId=${detail.team.id}`)}>
                    Theo dõi hoàn tiền
                  </Button>
                </section>
              </aside>
            </div>
            {canCancel && (
              <section className="flex w-full flex-col gap-3 rounded-2xl border border-error-100 bg-white p-5 mobile:p-4">
                <h2 className="text-body-bold font-body-bold text-error-700">Hủy toàn bộ đội</h2>
                <p className="text-caption font-caption text-subtext-color">
                  Chỉ đội trưởng được hủy trước hạn chốt đội. Hệ thống sẽ xử lý hoàn tiền cho các khoản đã thanh toán.
                </p>
                <label htmlFor="captain-cancel-reason" className="text-caption-bold font-caption-bold text-default-font">
                  Lý do hủy đội <span className="text-error-700" aria-hidden="true">*</span>
                </label>
                <textarea id="captain-cancel-reason" ref={reasonInputRef} required aria-required="true"
                  aria-invalid={Boolean(reasonError)} aria-describedby={reasonError ? "captain-cancel-reason-error" : undefined}
                  maxLength={255} rows={3} value={cancelReason}
                  onChange={(event) => { setCancelReason(event.target.value); setReasonError(""); }}
                  className={`w-full rounded-lg border bg-white p-3 text-body text-default-font outline-none focus-visible:border-error-600 ${
                    reasonError ? "border-error-600" : "border-neutral-border"
                  }`}
                  placeholder="Nhập lý do (3–255 ký tự)" />
                {reasonError && <p id="captain-cancel-reason-error" role="alert" className="text-caption text-error-700">{reasonError}</p>}
                <Button variant="secondary" disabled={cancelBusy || loadingDetail} onClick={() => void cancelTeam()}>
                  {cancelBusy ? "Đang hủy đội…" : "Hủy toàn bộ đội"}
                </Button>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default TeamCaptainManagement;
