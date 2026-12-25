import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { formatVietnamDateTime, getOpenMatches, type OpenMatch } from "@/lib/matches-api";

export default function ExploreTeams() {
  const [matches, setMatches] = useState<OpenMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getOpenMatches(controller.signal).then(list => {
      if (!controller.signal.aborted) {
        setMatches(list);
        setError("");
      }
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) {
        setMatches([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải danh sách đội.");
      }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  return (
    <div className="min-h-full w-full bg-[#f7f9fc] font-['Be_Vietnam_Pro']">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-9 px-10 py-9 mobile:px-4 mobile:py-5">
        <section className="flex min-h-[260px] flex-col justify-center rounded-[32px] bg-[#0b1120] px-14 py-12 mobile:px-6 mobile:py-8">
          <p className="text-sm font-semibold text-[#74e6f4]">CỘNG ĐỒNG THỂ THAO</p>
          <h1 className="mt-5 text-[48px] font-extrabold leading-tight text-white mobile:text-[32px]">Thêm một trận hay. Thêm vài người bạn mới.</h1>
          <p className="mt-3 text-lg text-[#d2d9e5]">Khám phá các đội đang mở đăng ký.</p>
          <Link to="/tao-doi-4-xac-nhan" className="mt-6 self-start rounded-xl bg-[#2888f0] px-5 py-3 font-semibold text-white focus-visible:outline-2 focus-visible:outline-white">Tạo đội mới</Link>
        </section>
        <section aria-labelledby="open-matches" className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="open-matches" className="text-[32px] font-bold text-[#101828] mobile:text-[26px]">Đội đang tìm thêm người</h2>
              <p className="text-sm text-[#667085]">Chỉ hiển thị đội mở đăng ký do máy chủ cung cấp. Thông tin chi tiết được kiểm tra ở bước xác nhận.</p>
            </div>
            <button type="button" disabled={loading} onClick={() => { setLoading(true); setRevision(value => value + 1); }}
              className="rounded-xl border border-[#e5e7eb] bg-white px-4 py-2 text-[#175bd8] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#175bd8]">Cập nhật danh sách</button>
          </div>
          {loading && <p role="status" className="rounded-2xl bg-white p-5">Đang tải danh sách đội…</p>}
          {error && <p role="alert" className="rounded-2xl border border-error-200 bg-white p-5 text-error-700">{error} <button type="button" className="underline" onClick={() => { setLoading(true); setRevision(value => value + 1); }}>Thử lại</button></p>}
          {!loading && !error && matches.length === 0 && <p role="status" className="rounded-2xl border border-[#e4e7ec] bg-white p-5">Hiện chưa có đội nào mở đăng ký.</p>}
          {!loading && !error && matches.length > 0 && (
            <ul className="grid w-full grid-cols-2 gap-5 mobile:grid-cols-1">
              {matches.map(match => <li key={match.id} className="flex flex-col gap-3 rounded-3xl border border-[#e4e7ec] bg-white p-6">
                <span className="self-start rounded-lg bg-[#e9f8f1] px-3 py-1 text-xs font-semibold text-[#087443]">Đang mở đăng ký</span>
                <h3 className="break-all text-lg font-bold text-[#101828]">Đội #{match.id}</h3>
                <dl className="grid grid-cols-2 gap-2 text-sm text-[#475467]">
                  <dt>Giờ chơi</dt><dd>{formatVietnamDateTime(match.startsAt)}</dd>
                  <dt>Hạn tham gia</dt><dd>{formatVietnamDateTime(match.cutoffAt)}</dd>
                  <dt>Tiền cọc</dt><dd>{match.depositAmount === null ? "Chưa công bố" : `${new Intl.NumberFormat("vi-VN").format(match.depositAmount)}đ`}</dd>
                </dl>
                <Link to={`/xac-nhan-tham-gia-doi?matchId=${encodeURIComponent(match.id)}`}
                  className="mt-auto self-start rounded-xl bg-[#175bd8] px-4 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-[#175bd8]">Xem và tham gia</Link>
              </li>)}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
