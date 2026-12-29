import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { PaymentQr } from "@/ui/components/PaymentQr/PaymentQr";
import {
  cancelMatch, formatVietnamDateTime, getMatch, getMatchRefunds, issuePaymentLink, issueSettlement,
  joinMatch, matchIdFromSearch, payWithWallet, trustedHttpsUrl, withdrawMatch,
  type MatchDetails, type Payment, type Refund,
} from "@/lib/matches-api";
import { formatVnd, getWallet } from "@/lib/wallet-api";
import { hasRenderableQr } from "@/lib/qr-payload";

const money = (amount: number) => new Intl.NumberFormat("vi-VN").format(amount) + "đ";

type Mode = "confirm" | "payment" | "detail";
const heading: Record<Mode, string> = {
  confirm: "Xác nhận tham gia đội",
  payment: "Thanh toán tiền cọc",
  detail: "Chi tiết đội của tôi",
};

export function MatchFlow({ mode }: { mode: Mode }) {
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
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể thanh toán bằng ví.");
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
        <div>
          <p className="text-sm font-semibold text-brand-700">THAM GIA ĐỘI</p>
          <h1 className="text-heading-2 font-heading-2 text-default-font">{heading[mode]}</h1>
          <p className="text-body font-body text-subtext-color">Trạng thái thanh toán và hoàn tiền được cập nhật từ hệ thống, không xác nhận bằng thao tác trên trang này.</p>
        </div>
        {!matchId && <div role="status" className="rounded-xl border border-neutral-200 bg-white p-6">Chưa có mã trận đấu hợp lệ. Mở liên kết có <code>?matchId=UUID</code> để xem thông tin; không thể tham gia hoặc thanh toán khi thiếu mã.</div>}
        {matchId && (
          <>
            <div className="flex items-center gap-3">
              <button type="button" className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand-600" onClick={refresh} disabled={busy || loading}>Cập nhật trạng thái</button>
              {loading && <span role="status">Đang tải dữ liệu…</span>}
            </div>
            {error && <p role="alert" className="rounded-xl border border-error-100 bg-white p-4 text-error-700">{error} <button type="button" className="underline" onClick={refresh}>Thử lại</button></p>}
            {notice && <p role="status" className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-brand-700">{notice}</p>}
            {details?.match.id === matchId && (
              <div className="grid w-full grid-cols-2 items-start gap-6 mobile:grid-cols-1">
                <section className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-6">
                  <h2 className="text-heading-3 font-heading-3">Thông tin đội</h2>
                  <dl className="grid grid-cols-2 gap-3 text-sm mobile:grid-cols-1">
                    <dt>Mã đội</dt><dd className="break-all font-semibold">{details.match.id}</dd>
                    <dt>Trạng thái đội</dt><dd>{details.match.status}</dd>
                    <dt>Đặt sân</dt><dd>{details.match.bookingStatus}</dd>
                    <dt>Số người</dt><dd>{details.match.minPlayers}–{details.match.maxPlayers}</dd>
                    <dt>Giờ bắt đầu</dt><dd>{formatVietnamDateTime(details.match.startsAt)}</dd>
                    <dt>Hạn chốt đội</dt><dd>{formatVietnamDateTime(details.match.cutoffAt)}</dd>
                    <dt>Hạn quyết toán</dt><dd>{formatVietnamDateTime(details.match.settlementDeadline)}</dd>
                    <dt>Giá sân</dt><dd>{money(details.match.courtPrice)}</dd>
                    <dt>Tiền cọc</dt><dd className="font-semibold">{money(details.match.depositAmount)}</dd>
                    <dt>Trạng thái tham gia</dt><dd>{participant?.status ?? "Chưa tham gia"}</dd>
                    {participant?.holdExpiresAt && <><dt>Giữ chỗ đến</dt><dd>{formatVietnamDateTime(participant.holdExpiresAt)}</dd></>}
                  </dl>
                  <p className="rounded-xl bg-warning-50 p-4 text-sm text-warning-800">Rút lui trước hạn chốt đội: hoàn 100% khoản đã thanh toán; sau hạn chốt: không hoàn tiền và không thể tự rút lui. Hủy toàn bộ đội: hoàn 100% khoản thực trả. Trạng thái hoàn tiền được ghi nhận riêng và có thể đang xử lý.</p>
                  {canJoin && <button type="button" disabled={busy || loading} onClick={join} className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600">{busy ? "Đang xử lý…" : "Xác nhận tham gia và tạo thanh toán"}</button>}
                  {canWithdraw && <button type="button" disabled={busy || loading} onClick={withdraw} className="rounded-xl border border-error-100 px-5 py-3 font-semibold text-error-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600">{busy ? "Đang xử lý…" : "Yêu cầu rút lui"}</button>}
                  {canCancel && <div className="flex flex-col gap-2">
                    <label htmlFor="cancel-reason" className="text-sm font-semibold">Lý do hủy đội</label>
                    <textarea id="cancel-reason" maxLength={255} value={cancelReason} onChange={event => setCancelReason(event.target.value)} className="rounded-lg border border-neutral-300 p-3" />
                    <button type="button" disabled={busy || loading} onClick={cancel} className="self-start rounded-lg border border-error-100 px-5 py-3 text-error-700 disabled:opacity-50">Hủy toàn bộ đội</button>
                  </div>}
                  {mode === "detail" && (isHost || ["HOLD", "PAID"].includes(participant?.status.toUpperCase() ?? "")) && (
                    <Link className="rounded-xl border border-brand-600 px-5 py-3 text-center font-semibold text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600" to={`/nguoi-choi/nhom-chat-doi?matchId=${matchId}`}>
                      Nhóm chat đội
                    </Link>
                  )}
                  {mode !== "detail" && <Link className="text-sm text-brand-700 underline" to={`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${matchId}`}>Xem trạng thái đội của tôi</Link>}
                </section>
                <aside className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-6">
                  <h2 className="text-heading-3 font-heading-3">Thanh toán và hoàn tiền</h2>
                  {payment ? (
                    <>
                      <p>Số tiền: <strong>{money(payment.amount)}</strong></p>
                      <p role="status">Trạng thái thanh toán: <strong>{payment.status}</strong>{paid ? " (máy chủ đã ghi nhận)" : " — chờ xác nhận từ PayOS/máy chủ"}{payment.method === "WALLET" ? " · ví" : ""}</p>
                      {paymentDue && <div className="flex flex-col gap-2 rounded-xl border border-neutral-200 p-4">
                        <h3 className="font-semibold">Trả bằng số dư ví</h3>
                        <p className="text-sm">Số dư ví: <strong>{balance === null ? "Đang tải…" : formatVnd(balance)}</strong></p>
                        <button type="button" disabled={busy || loading || balance === null || balance < payment.amount} onClick={() => payByWallet("deposit")} className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600">{busy ? "Đang xử lý…" : "Thanh toán bằng ví"}</button>
                        {balance !== null && balance < payment.amount && <p role="status" className="text-sm text-error-700">Số dư ví không đủ. Hãy <Link className="underline" to="/nguoi-choi/giao-dich-cua-toi">nạp thêm tiền vào ví</Link>.</p>}
                      </div>}
                      {paymentDue && checkoutUrl && <a href={checkoutUrl} className="rounded-xl bg-brand-600 px-5 py-3 text-center font-semibold text-white focus-visible:outline-2 focus-visible:outline-brand-600">Mở trang thanh toán an toàn</a>}
                      {paymentDue && hasQr && <PaymentQr value={payment.qrCode} alt="Mã QR thanh toán do máy chủ cung cấp" className="h-48 w-48 max-w-full object-contain" />}
                      {paymentDue && !checkoutUrl && !hasQr && <p>Chưa có liên kết hoặc mã QR thanh toán. Vui lòng cập nhật trạng thái.</p>}
                      {paymentDue && payment.checkoutUrl && !checkoutUrl && <p role="alert">Liên kết thanh toán không an toàn; không thể mở.</p>}
                      {paymentDue && !checkoutUrl && !hasQr && <button type="button" disabled={busy || loading} onClick={() => changePayment("deposit")} className="rounded-lg border border-brand-600 px-4 py-2 text-brand-700 disabled:opacity-50">Tạo lại liên kết thanh toán</button>}
                      {paymentDue && <p className="text-sm text-subtext-color">Đã chuyển khoản? Hãy cập nhật trạng thái. Việc gửi xác nhận không đồng nghĩa đã thanh toán.</p>}
                    </>
                  ) : <p>Chưa có khoản thanh toán từ máy chủ. Nếu bạn là đội trưởng, hãy cập nhật trạng thái sau khi tạo đội.</p>}
                  {canSettle && !settlementPayment && <button type="button" disabled={busy || loading} onClick={() => changePayment("settlement")} className="rounded-lg bg-brand-600 px-4 py-2 text-white disabled:opacity-50">Tạo khoản quyết toán còn thiếu</button>}
                  {settlementPayment && <>
                    <h3 className="font-semibold">Quyết toán của đội trưởng</h3>
                    <p>{money(settlementPayment.amount)} · {settlementPayment.status} (chỉ máy chủ xác nhận đã trả)</p>
                    {canSettle && settlementPayment.status.toUpperCase() === "PENDING" && <div className="flex flex-col gap-2 rounded-xl border border-neutral-200 p-4">
                      <h3 className="font-semibold">Trả bằng số dư ví</h3>
                      <p className="text-sm">Số dư ví: <strong>{balance === null ? "Đang tải…" : formatVnd(balance)}</strong></p>
                      <button type="button" disabled={busy || loading || balance === null || balance < settlementPayment.amount} onClick={() => payByWallet("settlement")} className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600">{busy ? "Đang xử lý…" : "Thanh toán bằng ví"}</button>
                      {balance !== null && balance < settlementPayment.amount && <p role="status" className="text-sm text-error-700">Số dư ví không đủ. Hãy <Link className="underline" to="/nguoi-choi/giao-dich-cua-toi">nạp thêm tiền vào ví</Link>.</p>}
                    </div>}
                    {canSettle && settlementPayment.status.toUpperCase() === "PENDING" && trustedHttpsUrl(settlementPayment.checkoutUrl) &&
                      <a href={trustedHttpsUrl(settlementPayment.checkoutUrl)!} className="rounded-lg bg-brand-600 px-4 py-2 text-center text-white">Mở trang thanh toán quyết toán</a>}
                    {canSettle && settlementPayment.status.toUpperCase() === "PENDING" && hasRenderableQr(settlementPayment.qrCode) &&
                      <PaymentQr value={settlementPayment.qrCode} alt="Mã QR quyết toán do máy chủ cung cấp" className="h-48 w-48 max-w-full object-contain" />}
                    {canSettle && settlementPayment.status.toUpperCase() === "PENDING" && !trustedHttpsUrl(settlementPayment.checkoutUrl) && !hasRenderableQr(settlementPayment.qrCode) &&
                      <button type="button" disabled={busy || loading} onClick={() => changePayment("settlement")} className="rounded-lg border border-brand-600 px-4 py-2 text-brand-700 disabled:opacity-50">Thử tạo lại liên kết quyết toán</button>}
                  </>}
                  <h3 className="font-semibold">Lịch sử hoàn tiền</h3>
                  {refunds.length ? <ul className="flex flex-col gap-3">{refunds.map(refund => <li key={refund.id} className="rounded-lg border border-neutral-200 p-3 text-sm"><strong>{money(refund.amount)}</strong> · {refund.status}<br />{refund.reason} · {formatVietnamDateTime(refund.createdAt)}</li>)}</ul> : <p className="text-sm text-subtext-color">Chưa có khoản hoàn tiền được ghi nhận.</p>}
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
