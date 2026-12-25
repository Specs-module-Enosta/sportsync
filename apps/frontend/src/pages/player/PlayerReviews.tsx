import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { formatVietnamDateTime } from "@/lib/matches-api";
import {
  getMyReviews,
  getPublicReviews,
  submitReview,
  type EligibleReview,
  type MyReviews,
  type PublicReview,
} from "@/lib/player-community-api";

const moderationLabel: Record<string, string> = {
  VISIBLE: "Đang hiển thị",
  APPROVED: "Đã duyệt",
  HIDDEN: "Đã ẩn",
};

export default function PlayerReviews() {
  const [data, setData] = useState<MyReviews | null>(null);
  const [publicReviews, setPublicReviews] = useState<PublicReview[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const loading = loadedKey !== reload;
  const [active, setActive] = useState<EligibleReview | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [level, setLevel] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getMyReviews(controller.signal), getPublicReviews(controller.signal).catch(() => [])])
      .then(([mine, publicList]) => {
        if (controller.signal.aborted) return;
        setData(mine);
        setPublicReviews(publicList);
        setError("");
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải đánh giá.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(reload); });
    return () => controller.abort();
  }, [reload]);

  async function sendReview() {
    if (!active) return;
    const levelValue = level.trim() === "" ? null : Number(level);
    if (levelValue !== null && (!Number.isFinite(levelValue) || levelValue < 0 || levelValue > 10)) {
      setError("Trình độ đề xuất phải từ 0 đến 10.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await submitReview({
        revieweeParticipantId: active.revieweeParticipantId,
        rating,
        comment: comment.trim() || undefined,
        recommendedLevel: levelValue,
      });
      setNotice(`Đã gửi đánh giá cho ${active.revieweeName || "người chơi"}. Đánh giá có thể bị ẩn nếu vi phạm.`);
      setActive(null);
      setRating(5);
      setComment("");
      setLevel("");
      setReload((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể gửi đánh giá.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1024px] flex-1 flex-col gap-6 px-8 py-10 mobile:px-4 mobile:py-6">
        <div className="flex w-full flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-caption-bold text-brand-700">HỒ SƠ THỂ THAO</p>
            <h1 className="text-heading-1 font-heading-1 text-neutral-900">Đánh giá người chơi</h1>
            <p className="text-body text-neutral-600">Đánh giá người chơi cùng trận sau khi trận đã bắt đầu. Danh tính người đánh giá không hiển thị công khai.</p>
          </div>
          <Link to="/nguoi-choi/bao-cao-vi-pham" className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-body-bold text-neutral-800 hover:bg-neutral-50">
            Báo cáo vi phạm
          </Link>
        </div>

        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error-300 bg-error-50 p-4 text-body-bold text-error-800">
            <span>{error}</span>
            <button type="button" className="underline" onClick={() => { setError(""); setReload((key) => key + 1); }}>Thử lại</button>
          </div>
        )}
        {notice && <p role="status" className="rounded-lg border border-success-300 bg-success-50 p-4 text-body-bold text-success-800">{notice}</p>}

        {loading ? (
          <p className="rounded-xl border border-neutral-200 bg-white p-6 text-body text-neutral-600">Đang tải đánh giá...</p>
        ) : !data ? null : (
          <>
            <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-5">
              <h2 className="text-heading-3 font-heading-3 text-neutral-900">Cần đánh giá ({data.eligible.length})</h2>
              {data.eligible.length === 0 ? (
                <p className="text-body text-neutral-600">Không có người chơi nào cần đánh giá.</p>
              ) : data.eligible.map((item) => (
                <article key={`${item.matchRoomId}:${item.revieweeParticipantId}`} className="flex flex-col gap-2 border-b border-neutral-100 pb-3 last:border-b-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-body-bold text-neutral-900">{item.revieweeName || "Người chơi"}</p>
                      <p className="text-caption text-neutral-600">{item.venueName} · {formatVietnamDateTime(item.startsAt)}</p>
                    </div>
                    {active?.revieweeParticipantId !== item.revieweeParticipantId && (
                      <button type="button" className="rounded-md bg-brand-600 px-4 py-2 text-caption-bold text-white" onClick={() => { setActive(item); setError(""); }}>
                        Viết đánh giá
                      </button>
                    )}
                  </div>
                  {active?.revieweeParticipantId === item.revieweeParticipantId && (
                    <div className="flex flex-col gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                      <label className="flex items-center gap-2 text-body text-neutral-800">
                        Điểm (1-5)
                        <select className="rounded-md border border-neutral-300 px-3 py-2" value={rating} onChange={(event) => setRating(Number(event.target.value))}>
                          {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}
                        </select>
                      </label>
                      <textarea className="min-h-[80px] w-full rounded-md border border-neutral-300 px-3 py-2 text-body" placeholder="Nhận xét (không bắt buộc)" maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} />
                      <label className="flex items-center gap-2 text-body text-neutral-800">
                        Trình độ đề xuất (0-10, không bắt buộc)
                        <input className="w-24 rounded-md border border-neutral-300 px-3 py-2" type="number" min={0} max={10} step={0.5} value={level} onChange={(event) => setLevel(event.target.value)} />
                      </label>
                      <div className="flex gap-2">
                        <button type="button" disabled={busy} className="rounded-md bg-brand-600 px-4 py-2 text-caption-bold text-white disabled:opacity-50" onClick={() => void sendReview()}>
                          {busy ? "Đang gửi..." : "Gửi đánh giá"}
                        </button>
                        <button type="button" disabled={busy} className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-caption-bold text-neutral-700" onClick={() => setActive(null)}>
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </section>

            <div className="grid w-full grid-cols-2 gap-5 mobile:grid-cols-1">
              <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-5">
                <h2 className="text-heading-3 font-heading-3 text-neutral-900">Đánh giá đã nhận ({data.received.length})</h2>
                {data.received.length === 0 ? (
                  <p className="text-body text-neutral-600">Chưa có đánh giá nào.</p>
                ) : data.received.map((item) => (
                  <article key={item.id} className="border-b border-neutral-100 pb-2 last:border-b-0 last:pb-0">
                    <p className="text-body-bold text-neutral-900">{item.rating}/5 · {item.revieweeName || "Bạn"}</p>
                    <p className="text-body text-neutral-700">{item.comment || "(Không có nhận xét)"}</p>
                    <p className="text-caption text-neutral-500">{item.venueName} · {formatVietnamDateTime(item.createdAt)}</p>
                  </article>
                ))}
              </section>
              <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-5">
                <h2 className="text-heading-3 font-heading-3 text-neutral-900">Đánh giá đã gửi ({data.given.length})</h2>
                {data.given.length === 0 ? (
                  <p className="text-body text-neutral-600">Bạn chưa gửi đánh giá nào.</p>
                ) : data.given.map((item) => (
                  <article key={item.id} className="border-b border-neutral-100 pb-2 last:border-b-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-body-bold text-neutral-900">{item.rating}/5 · {item.revieweeName || "Người chơi"}</p>
                      <span className="rounded-md bg-neutral-100 px-2 py-1 text-caption-bold text-neutral-700">{moderationLabel[item.moderationStatus] ?? item.moderationStatus}</span>
                    </div>
                    <p className="text-body text-neutral-700">{item.comment || "(Không có nhận xét)"}</p>
                    <p className="text-caption text-neutral-500">{item.venueName} · {formatVietnamDateTime(item.createdAt)}</p>
                  </article>
                ))}
              </section>
            </div>

            <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-5">
              <h2 className="text-heading-3 font-heading-3 text-neutral-900">Đánh giá công khai gần đây ({publicReviews.length})</h2>
              {publicReviews.length === 0 ? (
                <p className="text-body text-neutral-600">Chưa có đánh giá công khai.</p>
              ) : publicReviews.map((item) => (
                <article key={item.id} className="border-b border-neutral-100 pb-2 last:border-b-0 last:pb-0">
                  <p className="text-body-bold text-neutral-900">{item.rating}/5 · {item.revieweeName || "Người chơi"}</p>
                  <p className="text-body text-neutral-700">{item.comment || "(Không có nhận xét)"}</p>
                  <p className="text-caption text-neutral-500">{item.venueName} · {formatVietnamDateTime(item.createdAt)}</p>
                </article>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
