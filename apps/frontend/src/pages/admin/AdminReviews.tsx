import { useEffect, useState, type FormEvent } from "react";
import { adminStatusLabel, getAdminReviews, moderateAdminReview, type AdminReview } from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, FilterButton, cardClass, inputClass, smallInputClass } from "./AdminUi";

type StatusFilter = "ALL" | "VISIBLE" | "APPROVED" | "HIDDEN";

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "Tất cả" },
  { value: "VISIBLE", label: "Đang hiển thị" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "HIDDEN", label: "Đã ẩn" },
];

export default function AdminReviews() {
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${status}:${search}:${reloadKey}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getAdminReviews({ status, search }, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setReviews(list);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setReviews([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải đánh giá.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(requestKey); });
    return () => controller.abort();
  }, [status, search, reloadKey, requestKey]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    setError("");
    setSearch(searchText.trim());
  }

  async function moderate(review: AdminReview, action: "HIDE" | "KEEP") {
    const note = notes[review.id]?.trim() ?? "";
    if (!note) {
      setError("Vui lòng nhập lý do xử lý.");
      return;
    }
    setBusyId(review.id);
    setError("");
    setNotice("");
    try {
      await moderateAdminReview(review.id, action, note);
      setNotes((current) => ({ ...current, [review.id]: "" }));
      setNotice(action === "HIDE" ? "Đã ẩn đánh giá vi phạm và giữ lịch sử." : "Đã duyệt giữ lại đánh giá.");
      setReloadKey((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể xử lý đánh giá.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminLayout title="Kiểm duyệt đánh giá" description="Ẩn đánh giá vi phạm hoặc giữ lại đánh giá hợp lệ. Không thay đổi điểm đánh giá thay người gửi.">
      <form className="flex w-full flex-wrap gap-3" onSubmit={submitSearch}>
        <input
          className={`${inputClass} min-w-[240px] grow`}
          type="search"
          placeholder="Tìm theo nội dung, người đánh giá, người nhận hoặc mã"
          value={searchText}
          maxLength={100}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700">Tìm</button>
      </form>
      <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Lọc trạng thái đánh giá">
        {FILTERS.map((filter) => (
          <FilterButton key={filter.value} active={status === filter.value} onClick={() => { setStatus(filter.value); setNotice(""); setError(""); }}>
            {filter.label}
          </FilterButton>
        ))}
      </div>
      <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải đánh giá...</AdminLoading>
      ) : reviews.length === 0 ? (
        error ? null : <AdminEmpty>Không tìm thấy đánh giá phù hợp.</AdminEmpty>
      ) : (
        <div className="flex w-full flex-col gap-4">
          {reviews.map((review) => (
            <article key={review.id} className={cardClass}>
              <div className="flex w-full flex-wrap items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <h2 className="text-heading-3 font-heading-3 text-default-font">{review.rating}/5 · {review.revieweeName || review.revieweeEmail}</h2>
                  <p className="text-body text-neutral-700">
                    Người đánh giá: {review.reviewerName || review.reviewerEmail} ({review.reviewerEmail}) · Người nhận: {review.revieweeEmail}
                  </p>
                  <p className="text-caption text-neutral-600">{review.venueName} · {formatVietnamDateTime(review.startsAt)} · Mã đánh giá: {review.id}</p>
                </div>
                <span className={`rounded-md px-2 py-1 text-caption-bold ${review.moderationStatus === "HIDDEN" ? "bg-error-50 text-error-700" : review.moderationStatus === "APPROVED" ? "bg-success-50 text-success-800" : "bg-warning-50 text-warning-800"}`}>
                  {adminStatusLabel(review.moderationStatus)}
                </span>
              </div>
              <p className="text-body text-default-font">{review.comment || "(Không có nội dung nhận xét)"}</p>
              {review.moderationNote && (
                <p className="rounded-md bg-neutral-50 px-3 py-2 text-caption text-neutral-700">
                  Ghi chú kiểm duyệt: {review.moderationNote}{review.moderatedAt ? ` · ${formatVietnamDateTime(review.moderatedAt)}` : ""}
                </p>
              )}
              <p className="text-caption text-neutral-600">Không công khai danh tính người đánh giá cho người chơi. Không thay đổi điểm đánh giá thay cho người gửi.</p>
              <input
                className={smallInputClass}
                placeholder="Ghi chú / lý do xử lý"
                maxLength={500}
                value={notes[review.id] ?? ""}
                disabled={busyId === review.id}
                onChange={(event) => setNotes((current) => ({ ...current, [review.id]: event.target.value }))}
              />
              <div className="flex flex-wrap gap-2">
                {review.moderationStatus !== "HIDDEN" && (
                  <button type="button" disabled={!!busyId} className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50" onClick={() => void moderate(review, "HIDE")}>
                    {busyId === review.id ? "Đang xử lý..." : "Ẩn đánh giá vi phạm"}
                  </button>
                )}
                {review.moderationStatus !== "APPROVED" && (
                  <button type="button" disabled={!!busyId} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50" onClick={() => void moderate(review, "KEEP")}>
                    Giữ lại đánh giá
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
