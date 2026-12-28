import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { formatVietnamDateTime } from "@/lib/matches-api";
import { getReportOptions, submitViolationReport, type ReportOption } from "@/lib/player-community-api";

const CATEGORIES = [
  { value: "NO_SHOW", label: "Vắng mặt" },
  { value: "FAKE_ATTENDANCE", label: "Điểm danh hộ" },
  { value: "HARASSMENT", label: "Quấy rối" },
  { value: "PAYMENT", label: "Thanh toán" },
  { value: "OTHER", label: "Khác" },
] as const;

export default function PlayerReport() {
  const [options, setOptions] = useState<ReportOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["value"]>("OTHER");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getReportOptions(controller.signal)
      .then((list) => { if (!controller.signal.aborted) { setOptions(list); setError(""); } })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải danh sách người chơi.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const option = options.find((item) => `${item.matchRoomId}:${item.reportedUserId}` === selected);
    if (!option) {
      setError("Vui lòng chọn người chơi và trận đấu liên quan.");
      return;
    }
    if (description.trim().length < 10) {
      setError("Vui lòng mô tả chi tiết tối thiểu 10 ký tự.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await submitViolationReport({
        reportedUserId: option.reportedUserId,
        matchRoomId: option.matchRoomId,
        category,
        description: description.trim(),
      });
      setNotice("Đã gửi báo cáo vi phạm. Quản trị viên sẽ xem xét và cập nhật trạng thái.");
      setSelected("");
      setCategory("OTHER");
      setDescription("");
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể gửi báo cáo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[768px] flex-1 flex-col gap-6 px-8 py-10 mobile:px-4 mobile:py-6">
        <div className="flex flex-col gap-1">
          <p className="text-caption-bold text-brand-700">AN TOÀN CỘNG ĐỒNG</p>
          <h1 className="text-heading-1 font-heading-1 text-neutral-900">Báo cáo vi phạm</h1>
          <p className="text-body text-neutral-600">Gửi báo cáo về người chơi cùng trận. Danh tính người báo cáo chỉ hiển thị với bộ phận xử lý.</p>
        </div>
        <div className="flex flex-wrap gap-3 text-body-bold text-brand-700">
          <Link className="underline" to="/nguoi-choi/trust-score">Điểm uy tín &amp; khiếu nại</Link>
          <Link className="underline" to="/nguoi-choi/danh-gia-nguoi-choi">Đánh giá người chơi</Link>
        </div>

        {error && <p role="alert" className="rounded-lg border border-error-300 bg-error-50 p-4 text-body-bold text-error-800">{error}</p>}
        {notice && <p role="status" className="rounded-lg border border-success-300 bg-success-50 p-4 text-body-bold text-success-800">{notice}</p>}

        {loading ? (
          <p className="rounded-xl border border-neutral-200 bg-white p-6 text-body text-neutral-600">Đang tải danh sách người chơi...</p>
        ) : options.length === 0 ? (
          <p className="rounded-xl border border-neutral-200 bg-white p-6 text-body text-neutral-600">Bạn cần tham gia ít nhất một trận để gửi báo cáo.</p>
        ) : (
          <form className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-5" onSubmit={submit}>
            <label className="flex flex-col gap-2 text-body-bold text-neutral-900">
              Người chơi và trận đấu liên quan
              <select className="rounded-md border border-neutral-300 px-3 py-3 text-body" value={selected} onChange={(event) => setSelected(event.target.value)}>
                <option value="">-- Chọn --</option>
                {options.map((item) => {
                  const value = `${item.matchRoomId}:${item.reportedUserId}`;
                  return (
                    <option key={value} value={value}>
                      {item.reportedName || "Người chơi"} · {item.venueName} · {formatVietnamDateTime(item.startsAt)}
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-body-bold text-neutral-900">
              Loại vi phạm
              <select className="rounded-md border border-neutral-300 px-3 py-3 text-body" value={category} onChange={(event) => setCategory(event.target.value as typeof category)}>
                {CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-body-bold text-neutral-900">
              Mô tả chi tiết
              <textarea
                className="min-h-[120px] rounded-md border border-neutral-300 px-3 py-3 text-body"
                maxLength={2000}
                placeholder="Mô tả sự việc, thời gian và thông tin liên quan"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
            <button type="submit" disabled={busy} className="self-start rounded-md bg-brand-600 px-5 py-3 text-body-bold text-white disabled:opacity-50">
              {busy ? "Đang gửi..." : "Gửi báo cáo"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
