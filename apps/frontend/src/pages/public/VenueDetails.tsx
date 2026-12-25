import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { formatVnd } from "@/lib/courts-api";
import { validUuid } from "@/lib/matches-api";
import {
  createDirectBooking,
  getPublicVenueDetails,
  todayVietnamVenueDate,
  validVenueDate,
  VenueApiError,
  type PublicVenueDetails,
  type PublicVenueSlot,
} from "@/lib/public-venues-api";

const time = (value: string) => new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh",
}).format(new Date(value));

function VenueDetails() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const requestedDate = params.get("date");
  const [date, setDate] = useState(() =>
    requestedDate && validVenueDate(requestedDate) ? requestedDate : todayVietnamVenueDate());
  const [venue, setVenue] = useState<PublicVenueDetails | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookedId, setBookedId] = useState<string | null>(null);
  const slot: PublicVenueSlot | undefined = venue?.slots.find((item) => item.id === selected);

  useEffect(() => {
    if (!validUuid(id)) return;
    const controller = new AbortController();
    getPublicVenueDetails(id, date, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setVenue(result);
        setSelected(null);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setVenue(null);
        setError(cause instanceof Error ? cause.message : "Không thể tải chi tiết sân.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, date, retry]);

  async function submitBooking() {
    if (!slot || booking || bookedId) return;
    setBooking(true);
    setBookingError("");
    try {
      const result = await createDirectBooking(slot.id);
      setBookedId(result.id);
      setSelected(null);
      setVenue((current) => current ? {
        ...current, slots: current.slots.filter((item) => item.id !== slot.id),
      } : current);
    } catch (cause) {
      if (cause instanceof VenueApiError && cause.status === 401) {
        setBookingError("Vui lòng đăng nhập với tài khoản người chơi để đặt sân.");
      } else if (cause instanceof VenueApiError && cause.status === 409) {
        setBookingError("Khung giờ này vừa được đặt. Hãy tải lại danh sách.");
        setRetry((value) => value + 1);
      } else {
        setBookingError(cause instanceof Error ? cause.message : "Không thể đặt sân.");
      }
    } finally {
      setBooking(false);
    }
  }

  return (
    <div className="flex min-h-full w-full flex-col bg-page-background">
      <AppHeader mode="guest" />
      <main className="w-full px-12 py-8 mobile:px-4 mobile:py-5">
        <nav aria-label="Đường dẫn" className="mb-5 text-caption text-subtext-color">
          <Link to="/san-doi-tac" className="underline focus-visible:outline-2">Sân đối tác</Link> / Chi tiết sân
        </nav>
        {!validUuid(id) ? (
          <p role="alert" className="rounded-xl bg-white p-6">Chưa chọn sân hợp lệ. <Link to="/san-doi-tac" className="underline">Xem danh sách sân</Link></p>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-2 text-caption text-subtext-color">Sân đối tác · Lịch trống thực tế</p>
                <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">{venue?.name ?? "Chi tiết sân"}</h1>
                {venue && <p className="mt-2 text-body text-subtext-color">{venue.address}, {venue.areaName}, {venue.city}</p>}
              </div>
              <label className="flex flex-col gap-1 text-caption-bold font-caption-bold">
                Ngày chơi
                <input type="date" value={date} min={todayVietnamVenueDate()}
                  onChange={(event) => { if (validVenueDate(event.target.value)) { setLoading(true); setBookedId(null); setDate(event.target.value); } }}
                  className="h-11 rounded-md border border-neutral-border bg-white px-3 focus-visible:outline-2 focus-visible:outline-brand-600" />
              </label>
            </div>
            {loading ? <p role="status" className="rounded-xl bg-white p-6">Đang tải sân và khung giờ...</p> :
              error ? <div role="alert" className="rounded-xl bg-white p-6">
                <p>{error}</p>
                <button type="button" onClick={() => { setLoading(true); setRetry((value) => value + 1); }}
                  className="mt-3 underline focus-visible:outline-2">Thử lại</button>
              </div> : venue && (
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,360px)] items-start gap-8 mobile:grid-cols-1 mobile:gap-4">
                  <section className="min-w-0 rounded-xl border border-neutral-border bg-white p-6 mobile:p-4">
                    <div className="mb-4 flex items-center gap-2">
                      <Badge variant="brand">Sân đối tác</Badge>
                      <h2 className="text-heading-3 font-heading-3">Khung giờ trống · {date.split("-").reverse().join("/")}</h2>
                    </div>
                    {venue.slots.length === 0 ? (
                      <p role="status" className="text-body text-subtext-color">Không còn khung giờ trống cho ngày này. Hãy chọn ngày khác.</p>
                    ) : (
                      <ul className="grid grid-cols-2 gap-3 mobile:grid-cols-1">
                        {venue.slots.map((item) => (
                          <li key={item.id}>
                            <button type="button" aria-pressed={selected === item.id} onClick={() => { setSelected(item.id); setBookingError(""); }}
                              className={`w-full rounded-lg border p-4 text-left focus-visible:outline-2 focus-visible:outline-brand-600 ${
                                selected === item.id ? "border-brand-600 bg-brand-50" : "border-neutral-border hover:border-brand-600"
                              }`}>
                              <span className="block text-body-bold font-body-bold">{item.courtName} · {item.sportName}</span>
                              <span className="mt-1 block text-body">{time(item.startsAt)} – {time(item.endsAt)}</span>
                              <span className="mt-1 block text-caption-bold font-caption-bold">{formatVnd(item.price)}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                  <aside className="rounded-xl border border-neutral-border bg-white p-6 mobile:p-4">
                    <h2 className="text-heading-3 font-heading-3">Đặt sân trực tiếp</h2>
                    <p className="mt-2 text-caption text-subtext-color">
                      Xác nhận ngay khi khung giờ còn trống. Chưa thu tiền trực tuyến; số tiền sân chưa được thanh toán.
                    </p>
                    {bookedId ? (
                      <p role="status" className="mt-4 rounded-md bg-brand-50 p-3 text-body">
                        Đã xác nhận đặt sân. Mã đặt: <strong>{bookedId}</strong>. Thanh toán: chưa thu.
                      </p>
                    ) : slot ? (
                      <div className="mt-4 border-t border-neutral-border pt-4">
                        <p className="text-body-bold font-body-bold">{slot.courtName}</p>
                        <p className="text-body">{date.split("-").reverse().join("/")} · {time(slot.startsAt)} – {time(slot.endsAt)}</p>
                        <p className="mt-2 text-heading-3 font-heading-3">{formatVnd(slot.price)}</p>
                        <button type="button" disabled={booking} onClick={submitBooking}
                          className="mt-4 h-11 w-full rounded-md bg-brand-600 px-4 text-body-bold font-body-bold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600">
                          {booking ? "Đang xác nhận..." : "Xác nhận đặt sân · Chưa thanh toán"}
                        </button>
                      </div>
                    ) : <p className="mt-4 text-body text-subtext-color">Chọn một khung giờ trống để tiếp tục.</p>}
                    {bookingError && <p role="alert" className="mt-3 text-caption text-error-700">
                      {bookingError} {bookingError.includes("đăng nhập") && <Link className="underline" to={`/dang-nhap?next=${encodeURIComponent(`/chi-tiet-san?id=${id}&date=${date}`)}`}>Đăng nhập</Link>}
                    </p>}
                  </aside>
                </div>
              )}
          </>
        )}
      </main>
    </div>
  );
}

export default VenueDetails;
