import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AdminNotificationMenu } from "@/ui/components/AdminNotificationMenu";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Button } from "@/ui/components/Button";
import { decideAdminVenue, getPendingAdminVenues, type AdminVenue } from "@/lib/courts-api";

const NAV_ITEMS = [
  { label: "Tổng quan", path: "/quan-tri/tong-quan" },
  { label: "Người chơi", path: "/quan-tri/nguoi-choi" },
  { label: "Đội", path: "/quan-tri/doi" },
  { label: "Giao dịch & hoàn tiền", path: "/quan-tri/giao-dich-hoan-tien" },
  { label: "Sân đối tác", path: "/quan-tri/san-doi-tac" },
  { label: "Đối soát doanh thu", path: "/quan-tri/doi-soat-doanh-thu" },
];

const SAFETY_ITEMS = [
  { label: "Trust Score", path: "/quan-tri/trust-score" },
  { label: "Đánh giá", path: "/quan-tri/danh-gia" },
  { label: "Báo cáo vi phạm", path: "/quan-tri/bao-cao-vi-pham" },
];

const SYSTEM_ITEMS = [
  { label: "Thông báo", path: "/quan-tri/thong-bao" },
  { label: "Cài đặt hệ thống", path: "/quan-tri/cai-dat-he-thong" },
];

export default function AdminPartnerApproval() {
  const navigate = useNavigate();
  const [venues, setVenues] = useState<AdminVenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [savingId, setSavingId] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getPendingAdminVenues(controller.signal)
      .then((list) => { if (!controller.signal.aborted) { setVenues(list); setError(""); } })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Không thể tải hồ sơ.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reloadKey]);

  async function decide(venue: AdminVenue, decision: "APPROVED" | "REJECTED") {
    const reason = reasons[venue.id]?.trim();
    if (decision === "REJECTED" && !reason) {
      setError("Vui lòng nhập lý do từ chối hồ sơ.");
      return;
    }
    setError("");
    setNotice("");
    setSavingId(venue.id);
    try {
      await decideAdminVenue(venue.id, decision, reason);
      setNotice(`Đã ${decision === "APPROVED" ? "duyệt" : "từ chối"} cụm sân "${venue.name}".`);
      setVenues((current) => current.filter((item) => item.id !== venue.id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể xử lý hồ sơ.");
    } finally {
      setSavingId("");
    }
  }

  const navClass = "flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 text-left text-body font-body text-default-font hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand-600 mobile:w-auto mobile:flex-none";

  return (
    <div className="flex h-full min-h-screen w-full items-stretch gap-2 bg-page-background mobile:flex-col">
      <aside className="flex w-64 flex-none flex-col items-start gap-6 border-r border-solid border-neutral-border bg-default-background px-4 py-5 mobile:w-full mobile:flex-none mobile:flex-row mobile:items-center mobile:gap-3 mobile:overflow-x-auto mobile:border-r-0 mobile:border-b mobile:py-3">
        <div className="flex w-full items-center px-2 mobile:hidden">
          <BrandLogo badge="Quản trị" onClick={() => navigate("/quan-tri/tong-quan")} />
        </div>
        <nav aria-label="Điều hướng quản trị" className="flex w-full flex-1 flex-col items-start gap-1 mobile:flex-none mobile:flex-row mobile:items-center mobile:overflow-x-auto mobile:whitespace-nowrap">
          <span className="w-full px-3 pb-2 text-caption-bold font-caption-bold text-subtext-color mobile:hidden">Vận hành</span>
          {NAV_ITEMS.map((item) => (
            <button key={item.path} type="button" className={navClass} onClick={() => navigate(item.path)}>{item.label}</button>
          ))}
          <span className="w-full px-3 pb-2 pt-5 text-caption-bold font-caption-bold text-subtext-color mobile:hidden">An toàn &amp; kiểm duyệt</span>
          {SAFETY_ITEMS.map((item) => (
            <button key={item.path} type="button" className={navClass} onClick={() => navigate(item.path)}>{item.label}</button>
          ))}
          <span aria-current="page" className="flex min-h-[36px] w-full items-center rounded-md bg-brand-50 px-3 py-1.5 text-left text-body-bold font-body-bold text-brand-700 mobile:w-auto mobile:flex-none">Duyệt hồ sơ đối tác</span>
          <span className="w-full px-3 pb-2 pt-5 text-caption-bold font-caption-bold text-subtext-color mobile:hidden">Hệ thống</span>
          {SYSTEM_ITEMS.map((item) => (
            <button key={item.path} type="button" className={navClass} onClick={() => navigate(item.path)}>{item.label}</button>
          ))}
          <button type="button" className="mt-auto flex min-h-[40px] w-full items-center border-t border-neutral-border px-3 py-3 text-left text-body font-body text-error-700 hover:bg-error-50 focus-visible:outline-2 focus-visible:outline-error-700 mobile:mt-0 mobile:w-auto mobile:flex-none mobile:border-l mobile:border-t-0" onClick={() => navigate("/")}>Đăng xuất</button>
        </nav>
      </aside>

      <main className="flex min-w-0 grow flex-col items-start gap-5 px-8 py-7 mobile:w-full mobile:flex-none mobile:px-4">
        <div className="flex w-full justify-end">
          <AdminNotificationMenu />
        </div>
        <div>
          <h1 className="w-full text-heading-2 font-heading-2 text-default-font">Duyệt đối tác</h1>
          <p className="w-full text-body font-body text-neutral-600">Chỉ duyệt cụm sân đăng ký. Chủ sân tự khai báo sân con, giá và lịch trống.</p>
        </div>
        {error && (
          <div role="alert" className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-error-300 bg-error-50 p-4 text-body-bold text-error-800">
            <span>{error}</span>
            <Button variant="secondary" onClick={() => { setError(""); setLoading(true); setReloadKey((key) => key + 1); }}>Thử lại</Button>
          </div>
        )}
        {notice && <p role="status" className="w-full rounded-lg border border-success-300 bg-success-50 p-4 text-body-bold text-success-800">{notice}</p>}
        {loading ? (
          <p role="status" className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">Đang tải hồ sơ...</p>
        ) : venues.length === 0 ? (
          <p role="status" className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">Không có cụm sân nào chờ duyệt.</p>
        ) : venues.map((venue) => (
          <article key={venue.id} className="flex w-full flex-col gap-4 rounded-lg border border-neutral-border bg-white p-5">
            <span className="text-caption-bold font-caption-bold text-warning-800">
              Chờ duyệt{venue.createdAt ? ` · ${new Date(venue.createdAt).toLocaleDateString("vi-VN")}` : ""}
            </span>
            <h2 className="text-heading-3 font-heading-3 text-default-font">{venue.name}</h2>
            <p className="text-body font-body text-default-font">{venue.address} · {venue.areaName}, {venue.city}</p>
            <p className="text-body font-body text-neutral-600">Tài khoản đăng ký: {venue.ownerEmail}</p>
            <p className="text-caption font-caption text-neutral-600">
              Chỉ xác nhận sau khi đã kiểm tra thực tế địa điểm và quyền khai thác. Hệ thống chưa lưu giấy tờ xác minh hoặc lịch sử lý do từ chối.
            </p>
            <label className="flex w-full flex-col gap-2 text-body-bold font-body-bold text-default-font">
              Ghi chú / lý do từ chối (bắt buộc khi từ chối)
              <input
                className="rounded-md border border-neutral-300 px-3 py-3 text-body font-body"
                value={reasons[venue.id] ?? ""}
                maxLength={500}
                onChange={(event) => setReasons((current) => ({ ...current, [venue.id]: event.target.value }))}
              />
            </label>
            <div className="flex flex-wrap gap-3">
              <Button disabled={!!savingId} onClick={() => void decide(venue, "APPROVED")}>
                {savingId === venue.id ? "Đang xử lý..." : "Phê duyệt cụm sân"}
              </Button>
              <Button disabled={!!savingId} variant="secondary" onClick={() => void decide(venue, "REJECTED")}>Từ chối hồ sơ</Button>
            </div>
          </article>
        ))}
      </main>
    </div>
  );
}
