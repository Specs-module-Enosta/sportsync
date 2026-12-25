import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { createMatch, formatVietnamDateTime, formatVietnamTime, getCourtSlots, validUuid, type CourtSlot } from "@/lib/matches-api";

export default function CreateTeamStep4Confirm() {
  const [courtSlotId, setCourtSlotId] = useState("");
  const [slots, setSlots] = useState<CourtSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotsError, setSlotsError] = useState("");
  const [slotsRevision, setSlotsRevision] = useState(0);
  const [minPlayers, setMinPlayers] = useState("2");
  const [maxPlayers, setMaxPlayers] = useState("10");
  const [createdId, setCreatedId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getCourtSlots(controller.signal).then(list => {
      if (!controller.signal.aborted) {
        setSlots(list);
        setCourtSlotId(current => list.some(slot => slot.id === current) ? current : "");
        setSlotsError("");
      }
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setSlotsError(cause instanceof Error ? cause.message : "Không thể tải khung giờ sân.");
    }).finally(() => {
      if (!controller.signal.aborted) setSlotsLoading(false);
    });
    return () => controller.abort();
  }, [slotsRevision]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const min = Number(minPlayers);
    const max = Number(maxPlayers);
    if (!validUuid(courtSlotId) || !slots.some(slot => slot.id === courtSlotId)) {
      setInvalid("Hãy chọn khung giờ sân còn trống từ danh sách.");
      return;
    }
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max > 100 || min > max) {
      setInvalid("Số người phải là số nguyên từ 1 đến 100 và tối thiểu không vượt tối đa.");
      return;
    }
    setInvalid("");
    setError("");
    setBusy(true);
    try {
      const result = await createMatch({ courtSlotId: courtSlotId.trim(), minPlayers: min, maxPlayers: max });
      setCreatedId(result.match.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tạo đội. Hãy thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-full w-full bg-neutral-50 font-['Be_Vietnam_Pro']">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-8 py-8 mobile:px-4">
        <h1 className="text-heading-1 font-heading-1 text-default-font">Tạo đội mới</h1>
        <nav className="grid grid-cols-4 gap-3 text-caption mobile:grid-cols-2" aria-label="Các bước tạo đội">
          <span>1. Thông tin đội</span><span>2. Sân và thời gian</span><span>3. Quỹ chung</span><strong className="text-brand-700">4. Xác nhận</strong>
        </nav>
        <section className="flex flex-col gap-5 rounded-lg border border-neutral-border bg-white p-6">
          <h2 className="text-heading-2 font-heading-2">Kiểm tra trước khi tạo đội</h2>
          <p className="text-body text-neutral-700">Các bước trước hiện chỉ là bản minh họa. Hãy chọn khung giờ sân còn trống từ máy chủ. Tiền cọc và thời hạn sẽ do máy chủ xác định; không có giao dịch hay xác nhận sân chỉ từ thao tác này.</p>
          {!createdId ? (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 font-semibold" htmlFor="court-slot-id">Khung giờ sân có sẵn
                <select id="court-slot-id" required disabled={slotsLoading || !!slotsError} value={courtSlotId} onChange={event => setCourtSlotId(event.target.value)}
                  className="rounded-lg border border-neutral-300 p-3 font-normal focus-visible:outline-2 focus-visible:outline-brand-600">
                  <option value="">Chọn sân và giờ chơi</option>
                  {slots.map(slot => <option key={slot.id} value={slot.id}>{slot.venueName} · {slot.sportCode} · {formatVietnamDateTime(slot.startsAt)} – {formatVietnamTime(slot.endsAt)} · {new Intl.NumberFormat("vi-VN").format(Number(slot.price))}đ</option>)}
                </select>
              </label>
              {slotsLoading && <p role="status">Đang tải sân trống…</p>}
              {slotsError && <p role="alert" className="text-error-700">{slotsError} <button type="button" className="underline" onClick={() => { setSlotsLoading(true); setSlotsRevision(value => value + 1); }}>Thử lại</button></p>}
              {!slotsLoading && !slotsError && slots.length === 0 && <p role="status">Chưa có khung giờ sân trống; không thể tạo đội lúc này.</p>}
              <div className="grid grid-cols-2 gap-4 mobile:grid-cols-1">
                <label className="flex flex-col gap-1 font-semibold" htmlFor="min-players">Số người tối thiểu
                  <input id="min-players" type="number" min="1" max="100" required value={minPlayers} onChange={event => setMinPlayers(event.target.value)} className="rounded-lg border border-neutral-300 p-3 font-normal" />
                </label>
                <label className="flex flex-col gap-1 font-semibold" htmlFor="max-players">Số người tối đa
                  <input id="max-players" type="number" min="1" max="100" required value={maxPlayers} onChange={event => setMaxPlayers(event.target.value)} className="rounded-lg border border-neutral-300 p-3 font-normal" />
                </label>
              </div>
              {invalid && <p role="alert" className="text-error-700">{invalid}</p>}
              {error && <p role="alert" className="text-error-700">{error}</p>}
              <button type="submit" disabled={busy || slotsLoading || !!slotsError || slots.length === 0} className="self-start rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600">{busy ? "Đang tạo đội…" : "Xác nhận tạo đội"}</button>
            </form>
          ) : (
            <div role="status" className="flex flex-col gap-3 rounded-lg bg-brand-50 p-4">
              <strong>Máy chủ đã tạo đội: {createdId}</strong>
              <p>Thanh toán cọc của đội trưởng chưa được xác nhận. Mở trang thanh toán để xem khoản cọc và tiếp tục qua PayOS.</p>
              <Link to={`/thanh-toan?matchId=${createdId}`} className="self-start rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white">Xem thanh toán và trạng thái</Link>
            </div>
          )}
        </section>
        <Link to="/tao-doi-3-thiet-lap-quy-chung" className="text-brand-700 underline">Quay lại</Link>
      </main>
    </div>
  );
}
