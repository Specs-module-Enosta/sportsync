import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { PaymentQr } from "@/ui/components/PaymentQr/PaymentQr";
import {
  cancelMatch, formatVietnamDateTime, formatVietnamTime, getMatch, getMatchRefunds, issuePaymentLink,
  issueSettlement, joinMatch, matchIdFromSearch, payWithWallet, trustedHttpsUrl, withdrawMatch,
  type MatchDetails, type Payment, type Refund,
} from "@/lib/matches-api";
import { formatVnd, getWallet } from "@/lib/wallet-api";
import { hasRenderableQr } from "@/lib/qr-payload";

const money = (amount: number) => new Intl.NumberFormat("vi-VN").format(amount) + "đ";

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán thất bại",
  CANCELLED: "Đã hủy",
  EXPIRED: "Hết hạn",
  REFUNDED: "Đã hoàn tiền",
  NEEDS_RECONCILIATION: "Chờ đối soát",
};

const PARTICIPANT_STATUS_LABEL: Record<string, string> = {
  HOLD: "Đang giữ chỗ",
  PAID: "Đã thanh toán",
  WAITLISTED: "Danh sách chờ",
  WITHDRAWN: "Đã rút lui",
  CANCELLED: "Đã hủy",
  EXPIRED: "Hết hạn",
  REFUNDED: "Đã hoàn tiền",
};

function statusLabel(map: Record<string, string>, status: string) {
  return map[status.toUpperCase()] ?? status;
}

const TEAM_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Chờ đội trưởng thanh toán",
  OPEN: "Đang mở",
  PENDING_SETTLEMENT: "Chờ quyết toán",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Đã kết thúc",
  CANCELLED: "Đã hủy",
};

function teamStatusLabel(status: string) {
  return statusLabel(TEAM_STATUS_LABEL, status);
}

function teamBadge(status: string): "success" | "warning" | "error" | "brand" | "neutral" {
  switch (status.toUpperCase()) {
    case "CONFIRMED":
    case "COMPLETED":
      return "success";
    case "OPEN":
      return "brand";
    case "PENDING_SETTLEMENT":
    case "DRAFT":
      return "warning";
    case "CANCELLED":
      return "error";
    default:
      return "neutral";
  }
}

function participantBadge(status: string): "success" | "warning" | "error" | "neutral" {
  switch (status.toUpperCase()) {
    case "PAID":
      return "success";
    case "HOLD":
    case "WAITLISTED":
      return "warning";
    case "WITHDRAWN":
    case "CANCELLED":
    case "EXPIRED":
    case "REFUNDED":
      return "error";
    default:
      return "neutral";
  }
}

function paymentBadge(status: string): "success" | "warning" | "error" | "neutral" {
  switch (status.toUpperCase()) {
    case "PAID":
      return "success";
    case "PENDING":
    case "NEEDS_RECONCILIATION":
      return "warning";
    case "FAILED":
    case "CANCELLED":
    case "EXPIRED":
      return "error";
    default:
      return "neutral";
  }
}

function refundStatusLabel(status: string) {
  switch (status.toUpperCase()) {
    case "COMPLETED":
      return "Đã hoàn";
    case "PENDING":
      return "Đang xử lý";
    case "FAILED":
      return "Hoàn tiền thất bại";
    default:
      return status;
  }
}

function refundBadge(status: string): "success" | "warning" | "error" | "neutral" {
  switch (status.toUpperCase()) {
    case "COMPLETED":
      return "success";
    case "PENDING":
      return "warning";
    case "FAILED":
      return "error";
    default:
      return "neutral";
  }
}

type Mode = "confirm" | "payment" | "detail";
type PayMethod = "wallet" | "qr";

function MethodPicker({ value, onChange }: { value: PayMethod; onChange: (next: PayMethod) => void }) {
  const options: { key: PayMethod; label: string }[] = [
    { key: "wallet", label: "Ví SportSync" },
    { key: "qr", label: "Mã QR / chuyển khoản" },
  ];
  return (
    <div role="radiogroup" aria-label="Phương thức thanh toán" className="grid grid-cols-2 gap-2 mobile:grid-cols-1">
      {options.map(option => {
        const selected = option.key === value;
        return (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.key)}
            className={`rounded-xl border px-4 py-3 text-sm font-semibold ${selected ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-300 bg-white text-default-font hover:bg-neutral-100"}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const heading: Record<Mode, string> = {
  confirm: "Xác nhận tham gia đội",
  payment: "Thanh toán tiền cọc",
  detail: "Chi tiết đội của tôi",
};

export function MatchFlow({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const matchId = matchIdFromSearch(search);
  const [details, setDetails] = useState<MatchDetails | null>(null);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(Boolean(matchId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const [settlement, setSettlement] = useState<{ matchId: string; payment: Payment } | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [method, setMethod] = useState<PayMethod>("wallet");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!matchId) return;
    const controller = new AbortController();
    getMatch(matchId, controller.signal)
      .then(async match => {
        if (!controller.signal.aborted) {
          setDetails(match);
          setRefunds([]);
          setSettlement(previous => match.settlementPayment ? { matchId, payment: match.settlementPayment } :
            previous?.matchId === matchId && match.match.status.toUpperCase() === "PENDING_SETTLEMENT" ? previous : null);
          setError("");
        }
        // Nonparticipants are forbidden from viewing refunds; joining must remain available.
        if (match.participant) {
          try {
            const refundList = await getMatchRefunds(matchId, controller.signal);
            if (!controller.signal.aborted) setRefunds(refundList);
          } catch (cause) {
            if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải lịch sử hoàn tiền.");
          }
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setDetails(null);
          setError(cause instanceof Error ? cause.message : "Không thể tải dữ liệu. Vui lòng thử lại.");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [matchId, revision]);

  useEffect(() => {
    const controller = new AbortController();
    getWallet(controller.signal)
      .then(summary => { if (!controller.signal.aborted) setBalance(summary.wallet.balance); })
      .catch(() => { /* Keep paying by wallet unavailable while the balance cannot be loaded. */ });
    return () => controller.abort();
  }, [revision]);

  const refresh = useCallback(() => {
    setLoading(true);
    setRevision(value => value + 1);
  }, []);

  async function join() {
    if (!matchId || busy) return;
    if (!details || details.match.status.toUpperCase() !== "OPEN" || Date.parse(details.match.cutoffAt) <= now) {
      setError("Đã qua hạn tham gia. Hãy cập nhật trạng thái.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const joined = await joinMatch(matchId);
      setDetails(current => current && { ...current, participant: joined.participant, payment: joined.payment });
      setNotice("Đã gửi yêu cầu tham gia. Chỗ của bạn chỉ được xác nhận khi máy chủ ghi nhận thanh toán.");
      refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tham gia. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  async function withdraw() {
    if (!details || Date.parse(details.match.cutoffAt) <= now) {
      setError("Đã qua hạn rút lui. Hãy cập nhật trạng thái.");
      return;
    }
    if (!matchId || busy || !window.confirm("Gửi yêu cầu rút lui? Khoản hoàn (nếu có) sẽ do máy chủ xác định.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await withdrawMatch(matchId);
      setDetails(current => current && { ...current, participant: result.participant });
      setRefunds(result.refunds);
      setNotice(result.refunds.length ? "Đã rút lui; xem trạng thái hoàn tiền bên dưới." : "Đã rút lui. Chưa có khoản hoàn tiền được ghi nhận.");
      refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể rút lui. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  async function changePayment(kind: "deposit" | "settlement") {
    if (!matchId || busy) return;
    if (!details || Date.parse(kind === "settlement" ? details.match.settlementDeadline ?? "" : details.match.cutoffAt) <= now ||
      (kind === "deposit" && participant?.holdExpiresAt && Date.parse(participant.holdExpiresAt) <= now)) {
      setError("Hạn thanh toán đã kết thúc. Hãy cập nhật trạng thái.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const next = kind === "deposit" ? await issuePaymentLink(matchId) : await issueSettlement(matchId);
      if (kind === "deposit") setDetails(current => current && { ...current, payment: next });
      else setSettlement({ matchId, payment: next });
      setNotice("Đã lấy liên kết từ máy chủ. Thanh toán vẫn chờ xác nhận từ PayOS.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể lấy liên kết thanh toán.");
    } finally {
      setBusy(false);
    }
  }

  async function payByWallet(kind: "deposit" | "settlement") {
    if (!matchId || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const next = await payWithWallet(matchId, kind === "deposit" ? "DEPOSIT" : "SETTLEMENT");
      if (kind === "deposit") setDetails(current => current && { ...current, payment: next });
      else setSettlement({ matchId, payment: next });
      setNotice("Đã thanh toán bằng ví. Số dư ví đã được cập nhật.");
      window.dispatchEvent(new Event("wallet:updated"));
      refresh();
      navigate("/nguoi-choi/doi-cua-toi");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể thanh toán bằng ví.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmTransfer(kind: "deposit" | "settlement") {
    if (!matchId || busy) return;
    setBusy(true);
    setError("");
    setNotice("Đang kiểm tra thanh toán với máy chủ…");
    try {
      const next = await getMatch(matchId);
      setDetails(next);
      if (next.settlementPayment) setSettlement({ matchId, payment: next.settlementPayment });
      const target = kind === "deposit" ? next.payment : next.settlementPayment;
      if (target?.status.toUpperCase() === "PAID") {
        setNotice("Đã ghi nhận thanh toán. Chỗ của bạn đã được giữ.");
        window.dispatchEvent(new Event("wallet:updated"));
        navigate("/nguoi-choi/doi-cua-toi");
        return;
      }
      setNotice("Hệ thống chưa nhận được khoản chuyển khoản. Chờ vài giây rồi bấm lại.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể kiểm tra thanh toán.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!matchId || busy) return;
    if (!details || Date.parse(details.match.cutoffAt) <= now) {
      setError("Đã qua hạn hủy đội. Hãy cập nhật trạng thái.");
      return;
    }
    const reason = cancelReason.trim();
    if (reason.length < 3 || reason.length > 255) {
      setError("Lý do hủy phải có từ 3 đến 255 ký tự.");
      return;
    }
    if (!window.confirm("Xác nhận hủy toàn bộ đội? Máy chủ sẽ xử lý hoàn tiền.")) return;
    setBusy(true);
    setError("");
    try {
      const result = await cancelMatch(matchId, reason);
      setDetails(current => current && { ...current, match: { ...current.match, status: result.status } });
      setNotice("Máy chủ đã ghi nhận hủy đội. Xem trạng thái hoàn tiền sau khi cập nhật.");
      refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể hủy đội.");
    } finally {
      setBusy(false);
    }
  }

  const payment = details?.payment;
  const checkoutUrl = trustedHttpsUrl(payment?.checkoutUrl);
  const hasQr = hasRenderableQr(payment?.qrCode);
  const participant = details?.participant;
  const isHost = !!details && !!participant?.userId && participant.userId === details.match.hostUserId;
  const beforeCutoff = !!details && Date.parse(details.match.cutoffAt) > now;
  const beforeHoldExpiry = !participant?.holdExpiresAt || Date.parse(participant.holdExpiresAt) > now;
  const beforeSettlementDeadline = !!details?.match.settlementDeadline && Date.parse(details.match.settlementDeadline) > now;
  const paymentStatus = payment?.status.toUpperCase();
  const paid = paymentStatus === "PAID";
  const active = participant && !["WITHDRAWN", "CANCELLED", "EXPIRED", "REFUNDED"].includes(participant.status.toUpperCase());
  const paymentDue = active && payment?.status.toUpperCase() === "PENDING" && beforeCutoff && beforeHoldExpiry;
  const canJoin = details && !isHost && !active && details.match.status.toUpperCase() === "OPEN" && beforeCutoff;
  const canWithdraw = active && !isHost && beforeCutoff && ["DRAFT", "OPEN"].includes(details?.match.status.toUpperCase() ?? "") &&
    ["HOLD", "PAID"].includes(participant.status.toUpperCase());
  const canSettle = isHost && details?.match.status.toUpperCase() === "PENDING_SETTLEMENT" && beforeSettlementDeadline;
  const canCancel = isHost && beforeCutoff && !["CANCELLED", "COMPLETED"].includes(details?.match.status.toUpperCase() ?? "");
  const settlementPayment = details?.settlementPayment ?? (settlement?.matchId === matchId ? settlement.payment : null);

  return (
    <div className="min-h-full w-full bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1152px] flex-col gap-6 px-8 py-10 mobile:px-4 mobile:py-6">
        <div className="flex w-full flex-col items-start gap-2">
          <span className="text-caption font-caption text-subtext-color">Đội của tôi / {heading[mode]}</span>
          <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">{heading[mode]}</h1>
          <p className="text-body font-body text-subtext-color">
            {mode === "confirm"
              ? "Kiểm tra thông tin đội, chỗ của bạn và khoản cọc trước khi xác nhận tham gia."
              : "Trạng thái thanh toán và hoàn tiền được cập nhật từ hệ thống, không xác nhận bằng thao tác trên trang này."}
          </p>
        </div>
        {!matchId && (
          <div role="status" className="flex w-full flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-6 shadow-sm">
            <p className="text-body font-body text-default-font">Chưa có mã đội hợp lệ.</p>
            <p className="text-body font-body text-subtext-color">
              Hãy mở trang này từ danh sách đội để xem thông tin và xác nhận tham gia.
            </p>
            <Link to="/kham-pha-doi" className="text-caption-bold font-caption-bold text-brand-700 underline">
              Xem danh sách đội đang mở
            </Link>
          </div>
        )}
        {matchId && (
          <>
            {loading && (
              <span role="status" className="text-caption font-caption text-subtext-color">Đang tải dữ liệu…</span>
            )}
            {error && (
              <p role="alert" className="w-full rounded-xl border border-solid border-error-100 bg-default-background px-4 py-3 text-body font-body text-error-700">
                {error}{" "}<button type="button" className="underline" onClick={refresh}>Thử lại</button>
              </p>
            )}
            {notice && (
              <p role="status" className="w-full rounded-xl border border-solid border-brand-200 bg-brand-50 px-4 py-3 text-body font-body text-brand-700">{notice}</p>
            )}
            {details?.match.id === matchId && (
              <div className="grid w-full grid-cols-2 items-start gap-6 mobile:grid-cols-1">
                <section className="flex flex-col gap-5 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-6 shadow-sm">
                  <div className="flex w-full items-start justify-between gap-4 mobile:flex-col">
                    <div className="flex flex-col items-start gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={teamBadge(details.match.status)}>{teamStatusLabel(details.match.status)}</Badge>
                        <Badge variant={participant ? participantBadge(participant.status) : "neutral"}>
                          {participant ? statusLabel(PARTICIPANT_STATUS_LABEL, participant.status) : "Chưa tham gia"}
                        </Badge>
                      </div>
                      <h2 className="text-heading-2 font-heading-2 text-default-font">{details.match.teamName?.trim() || "Đội chưa đặt tên"}</h2>
                      <p className="text-body font-body text-default-font">{details.match.locationName}</p>
                      <p className="text-caption font-caption text-subtext-color">{details.match.locationAddress}</p>
                    </div>
                    <div className="flex flex-none flex-col items-end gap-0.5 mobile:items-start">
                      <span className="text-caption font-caption text-subtext-color">Mã đội</span>
                      <span className="text-body-bold font-body-bold text-default-font">{details.match.id.slice(0, 8).toUpperCase()}</span>
                    </div>
                  </div>

                  <div className="flex w-full flex-col items-start gap-3 rounded-lg bg-neutral-50 px-5 py-4">
                    <div className="flex w-full items-start justify-between gap-4">
                      <span className="whitespace-nowrap text-body font-body text-subtext-color">Thời gian</span>
                      <span className="text-right text-body-bold font-body-bold text-default-font">
                        {formatVietnamDateTime(details.match.startsAt)} · {formatVietnamTime(details.match.startsAt)} – {formatVietnamTime(details.match.endsAt)}
                      </span>
                    </div>
                    <div className="flex w-full items-start justify-between gap-4">
                      <span className="whitespace-nowrap text-body font-body text-subtext-color">Số người</span>
                      <span className="text-right text-body-bold font-body-bold text-default-font">{details.match.minPlayers}–{details.match.maxPlayers} người</span>
                    </div>
                    <div className="flex w-full items-start justify-between gap-4">
                      <span className="whitespace-nowrap text-body font-body text-subtext-color">Tiền sân</span>
                      <span className="text-right text-body-bold font-body-bold text-default-font">{money(details.match.courtPrice)}</span>
                    </div>
                    <div className="flex w-full items-start justify-between gap-4">
                      <span className="whitespace-nowrap text-body font-body text-subtext-color">Cọc mỗi thành viên</span>
                      <span className="text-right text-body-bold font-body-bold text-default-font">{money(details.match.depositAmount)}</span>
                    </div>
                    <div className="flex w-full items-start justify-between gap-4">
                      <span className="whitespace-nowrap text-body font-body text-subtext-color">Hạn chốt đội</span>
                      <span className="text-right text-body-bold font-body-bold text-default-font">{formatVietnamDateTime(details.match.cutoffAt)}</span>
                    </div>
                    {details.match.settlementDeadline && (
                      <div className="flex w-full items-start justify-between gap-4">
                        <span className="whitespace-nowrap text-body font-body text-subtext-color">Hạn quyết toán</span>
                        <span className="text-right text-body-bold font-body-bold text-default-font">{formatVietnamDateTime(details.match.settlementDeadline)}</span>
                      </div>
                    )}
                    {participant?.holdExpiresAt && (
                      <div className="flex w-full items-start justify-between gap-4">
                        <span className="whitespace-nowrap text-body font-body text-subtext-color">Giữ chỗ đến</span>
                        <span className="text-right text-body-bold font-body-bold text-default-font">{formatVietnamDateTime(participant.holdExpiresAt)}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex w-full items-start gap-3 rounded-lg border border-solid border-neutral-border px-4 py-3">
                    <svg className="text-body font-body text-brand-600" width="1em" height="1em" viewBox="0 0 24 24">
                      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 15h-2v-6h2zm0-8h-2V7h2z" fill="currentColor" fillOpacity="1" />
                    </svg>
                    <span className="grow shrink-0 basis-0 text-caption font-caption text-subtext-color">
                      Rút lui trước hạn chốt đội: hoàn 100% khoản đã thanh toán. Sau hạn chốt: không hoàn tiền và không thể tự rút lui. Hủy toàn bộ đội: hoàn 100% khoản thực trả.
                    </span>
                  </div>

                  {canJoin && (
                    <div className="flex w-full flex-col items-start gap-2">
                      <Button className="w-full" variant="primary" disabled={busy || loading} onClick={join}>
                        {busy ? "Đang xử lý…" : "Xác nhận tham gia đội"}
                      </Button>
                      <span className="text-caption font-caption text-subtext-color">
                        Sau khi xác nhận, bạn cần thanh toán tiền cọc để giữ chỗ. Chỗ chỉ được giữ khi hệ thống ghi nhận thanh toán.
                      </span>
                    </div>
                  )}
                  {canWithdraw && (
                    <Button className="w-full mobile:w-full" variant="secondary" disabled={busy || loading} onClick={withdraw}>
                      {busy ? "Đang xử lý…" : "Yêu cầu rút lui"}
                    </Button>
                  )}
                  {canCancel && (
                    <div className="flex w-full flex-col items-start gap-2">
                      <label htmlFor="cancel-reason" className="text-body-bold font-body-bold text-default-font">Lý do hủy đội</label>
                      <textarea id="cancel-reason" maxLength={255} value={cancelReason} onChange={event => setCancelReason(event.target.value)} className="w-full rounded-lg border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none" />
                      <Button variant="secondary" disabled={busy || loading} onClick={cancel}>
                        Hủy toàn bộ đội
                      </Button>
                    </div>
                  )}
                  {mode === "detail" && (isHost || ["HOLD", "PAID"].includes(participant?.status.toUpperCase() ?? "")) && (
                    <Link className="flex w-full items-center justify-center rounded-lg border border-solid border-brand-600 px-4 py-3 text-body-bold font-body-bold text-brand-700" to={`/nguoi-choi/nhom-chat-doi?matchId=${matchId}`}>
                      Nhóm chat đội
                    </Link>
                  )}
                  {mode !== "detail" && (
                    <Link className="text-caption-bold font-caption-bold text-brand-700 underline" to={`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${matchId}`}>
                      Xem trạng thái đội của tôi
                    </Link>
                  )}
                </section>
                <aside className="flex flex-col gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-6 shadow-sm">
                  <div className="flex w-full items-center justify-between gap-3">
                    <h2 className="text-heading-3 font-heading-3 text-default-font">Thanh toán</h2>
                    {payment && <Badge variant={paymentBadge(payment.status)}>{statusLabel(PAYMENT_STATUS_LABEL, payment.status)}</Badge>}
                  </div>
                  {payment ? (
                    <>
                      <div className="flex w-full items-end justify-between gap-3 rounded-lg bg-brand-50 px-4 py-3">
                        <div className="flex flex-col items-start gap-0.5">
                          <span className="text-caption font-caption text-subtext-color">Số tiền cần trả</span>
                          <span className="text-heading-2 font-heading-2 text-brand-700">{money(payment.amount)}</span>
                        </div>
                        <span className="text-caption font-caption text-subtext-color">
                          {payment.method === "WALLET" ? "Trả bằng ví" : payment.method === "PAYOS" ? "Qua PayOS" : ""}
                        </span>
                      </div>
                      <p className="text-caption font-caption text-subtext-color">
                        {paid
                          ? "Hệ thống đã ghi nhận khoản thanh toán này."
                          : "Hệ thống chưa ghi nhận khoản này. Chỗ chỉ được giữ khi thanh toán thành công."}
                      </p>
                      {paymentDue && (
                        <div className="flex flex-col items-stretch gap-3 rounded-lg border border-solid border-neutral-border px-4 py-4">
                          <h3 className="text-body-bold font-body-bold text-default-font">Chọn phương thức thanh toán</h3>
                          <MethodPicker value={method} onChange={setMethod} />
                          {method === "wallet" ? (
                            <>
                              <p className="text-body font-body text-subtext-color">
                                Số dư ví: <strong className="text-default-font">{balance === null ? "Đang tải…" : formatVnd(balance)}</strong>
                              </p>
                              <Button variant="primary" disabled={busy || loading || balance === null || balance < payment.amount} onClick={() => payByWallet("deposit")}>
                                {busy ? "Đang xử lý…" : "Thanh toán bằng ví"}
                              </Button>
                              {balance !== null && balance < payment.amount && (
                                <p role="status" className="text-caption font-caption text-error-700">
                                  Số dư ví không đủ. Hãy <Link className="underline" to="/nguoi-choi/giao-dich-cua-toi">nạp thêm tiền vào ví</Link>.
                                </p>
                              )}
                            </>
                          ) : (
                            <>
                              {hasQr && <PaymentQr value={payment.qrCode} alt="Mã QR thanh toán do máy chủ cung cấp" className="h-48 w-48 max-w-full object-contain self-center" />}
                              {checkoutUrl && (
                                <a href={checkoutUrl} className="rounded-lg bg-brand-600 px-5 py-3 text-center font-caption-bold text-white focus-visible:outline-2 focus-visible:outline-brand-600">
                                  Mở trang thanh toán an toàn
                                </a>
                              )}
                              {payment.checkoutUrl && !checkoutUrl && <p role="alert" className="text-caption font-caption text-error-700">Liên kết thanh toán không an toàn; không thể mở.</p>}
                              {!checkoutUrl && !hasQr && (
                                <>
                                  <p className="text-caption font-caption text-subtext-color">Chưa có liên kết hoặc mã QR thanh toán. Vui lòng cập nhật trạng thái.</p>
                                  <Button variant="secondary" disabled={busy || loading} onClick={() => changePayment("deposit")}>Tạo lại liên kết thanh toán</Button>
                                </>
                              )}
                              <Button variant="primary" disabled={busy || loading} onClick={() => confirmTransfer("deposit")}>
                                {busy ? "Đang kiểm tra…" : "Xác nhận thanh toán"}
                              </Button>
                              <p className="text-caption font-caption text-subtext-color">
                                Sau khi chuyển khoản, bấm “Xác nhận thanh toán”. Hệ thống chỉ xác nhận khi nhận được thanh toán.
                              </p>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  ) : canJoin ? (
                    <>
                      <div className="flex w-full items-end justify-between gap-3 rounded-lg bg-brand-50 px-4 py-3">
                        <div className="flex flex-col items-start gap-0.5">
                          <span className="text-caption font-caption text-subtext-color">Cọc dự kiến khi tham gia</span>
                          <span className="text-heading-2 font-heading-2 text-brand-700">{money(details.match.depositAmount)}</span>
                        </div>
                      </div>
                      <p className="text-caption font-caption text-subtext-color">
                        Bấm “Xác nhận tham gia đội” để hệ thống tạo khoản cọc. Sau đó bạn chọn trả bằng ví hoặc mã QR.
                      </p>
                    </>
                  ) : (
                    <p className="rounded-lg bg-neutral-50 px-4 py-3 text-body font-body text-subtext-color">
                      Chưa có khoản thanh toán. Nếu bạn là đội trưởng, hãy cập nhật trạng thái sau khi tạo đội.
                    </p>
                  )}
                  {canSettle && !settlementPayment && (
                    <Button variant="primary" disabled={busy || loading} onClick={() => changePayment("settlement")}>
                      Tạo khoản quyết toán còn thiếu
                    </Button>
                  )}
                  {settlementPayment && (
                    <>
                      <div className="flex w-full items-start justify-between gap-3 border-t border-solid border-neutral-200 pt-4">
                        <h3 className="text-body-bold font-body-bold text-default-font">Quyết toán của đội trưởng</h3>
                        <Badge variant={paymentBadge(settlementPayment.status)}>{statusLabel(PAYMENT_STATUS_LABEL, settlementPayment.status)}</Badge>
                      </div>
                      <div className="flex w-full items-end justify-between gap-3 rounded-lg bg-neutral-50 px-4 py-3">
                        <span className="text-caption font-caption text-subtext-color">Số tiền cần trả</span>
                        <span className="text-heading-3 font-heading-3 text-default-font">{money(settlementPayment.amount)}</span>
                      </div>
                      {canSettle && settlementPayment.status.toUpperCase() === "PENDING" && (
                        <div className="flex flex-col items-stretch gap-3 rounded-lg border border-solid border-neutral-border px-4 py-4">
                          <h3 className="text-body-bold font-body-bold text-default-font">Chọn phương thức thanh toán</h3>
                          <MethodPicker value={method} onChange={setMethod} />
                          {method === "wallet" ? (
                            <>
                              <p className="text-body font-body text-subtext-color">
                                Số dư ví: <strong className="text-default-font">{balance === null ? "Đang tải…" : formatVnd(balance)}</strong>
                              </p>
                              <Button variant="primary" disabled={busy || loading || balance === null || balance < settlementPayment.amount} onClick={() => payByWallet("settlement")}>
                                {busy ? "Đang xử lý…" : "Thanh toán bằng ví"}
                              </Button>
                              {balance !== null && balance < settlementPayment.amount && (
                                <p role="status" className="text-caption font-caption text-error-700">
                                  Số dư ví không đủ. Hãy <Link className="underline" to="/nguoi-choi/giao-dich-cua-toi">nạp thêm tiền vào ví</Link>.
                                </p>
                              )}
                            </>
                          ) : (
                            <>
                              {hasRenderableQr(settlementPayment.qrCode) &&
                                <PaymentQr value={settlementPayment.qrCode} alt="Mã QR quyết toán do máy chủ cung cấp" className="h-48 w-48 max-w-full object-contain self-center" />}
                              {trustedHttpsUrl(settlementPayment.checkoutUrl) &&
                                <a href={trustedHttpsUrl(settlementPayment.checkoutUrl)!} className="rounded-lg bg-brand-600 px-5 py-3 text-center font-caption-bold text-white">
                                  Mở trang thanh toán quyết toán
                                </a>}
                              {!trustedHttpsUrl(settlementPayment.checkoutUrl) && !hasRenderableQr(settlementPayment.qrCode) &&
                                <Button variant="secondary" disabled={busy || loading} onClick={() => changePayment("settlement")}>Thử tạo lại liên kết quyết toán</Button>}
                              <Button variant="primary" disabled={busy || loading} onClick={() => confirmTransfer("settlement")}>
                                {busy ? "Đang kiểm tra…" : "Xác nhận thanh toán"}
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  )}
                  <div className="flex w-full flex-col items-start gap-3 border-t border-solid border-neutral-200 pt-4">
                    <h3 className="text-body-bold font-body-bold text-default-font">Lịch sử hoàn tiền</h3>
                    {refunds.length ? (
                      <ul className="flex w-full flex-col gap-3">
                        {refunds.map(refund => (
                          <li key={refund.id} className="flex w-full flex-col gap-1 rounded-lg border border-solid border-neutral-200 px-4 py-3">
                            <div className="flex w-full items-center justify-between gap-3">
                              <span className="text-body-bold font-body-bold text-default-font">{money(refund.amount)}</span>
                              <Badge variant={refundBadge(refund.status)}>{refundStatusLabel(refund.status)}</Badge>
                            </div>
                            <span className="text-caption font-caption text-subtext-color">{refund.reason}</span>
                            <span className="text-caption font-caption text-subtext-color">{formatVietnamDateTime(refund.createdAt)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-caption font-caption text-subtext-color">Chưa có khoản hoàn tiền được ghi nhận.</p>
                    )}
                  </div>
                </aside>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function Checkout() {
  return <MatchFlow mode="payment" />;
}
