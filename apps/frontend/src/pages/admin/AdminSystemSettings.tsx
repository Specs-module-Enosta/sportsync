import { useEffect, useState } from "react";
import {
  activateAdminMaintenance,
  getAdminSettings,
  updateAdminSettings,
  type AdminSettings,
  type PlatformSettingsValues,
} from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import AdminLayout from "./AdminLayout";
import { AdminFeedback, AdminLoading, cardClass, inputClass, smallInputClass } from "./AdminUi";

function toVietnamLocal(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

function fromVietnamLocal(value: string): string | null {
  if (!value) return null;
  const date = new Date(`${value}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toNumberOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function set<K extends keyof PlatformSettingsValues>(
  form: PlatformSettingsValues,
  key: K,
  value: PlatformSettingsValues[K],
): PlatformSettingsValues {
  return { ...form, [key]: value };
}

export default function AdminSystemSettings() {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [form, setForm] = useState<PlatformSettingsValues | null>(null);
  const [applyNote, setApplyNote] = useState("");
  const [maintenanceNote, setMaintenanceNote] = useState("");
  const [busy, setBusy] = useState<"" | "draft" | "apply" | "maintenance">("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const loading = loadedKey !== reloadKey;

  useEffect(() => {
    const controller = new AbortController();
    getAdminSettings(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setSettings(result);
        setForm(result.draft ?? result.values);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : "Không thể tải cài đặt hệ thống.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(reloadKey); });
    return () => controller.abort();
  }, [reloadKey]);

  async function saveDraft() {
    if (!form || busy) return;
    setBusy("draft");
    setError("");
    setNotice("");
    try {
      const result = await updateAdminSettings("SAVE_DRAFT", form);
      setSettings(result);
      setForm(result.draft ?? result.values);
      setNotice("Đã lưu bản nháp. Cấu hình đang áp dụng chưa thay đổi.");
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể lưu bản nháp.");
    } finally {
      setBusy("");
    }
  }

  async function applySettings() {
    if (!form || busy) return;
    const note = applyNote.trim();
    if (!note) {
      setError("Vui lòng nhập ghi chú xác nhận trước khi áp dụng cấu hình.");
      return;
    }
    setBusy("apply");
    setError("");
    setNotice("");
    try {
      const result = await updateAdminSettings("APPLY", form, note);
      setSettings(result);
      setForm(result.values);
      setApplyNote("");
      setNotice("Đã xác nhận và áp dụng cấu hình. Chính sách mới không áp dụng ngược cho giao dịch cũ.");
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể áp dụng cấu hình.");
    } finally {
      setBusy("");
    }
  }

  async function activateMaintenance() {
    if (!form || busy) return;
    const note = maintenanceNote.trim();
    if (!form.maintenanceStartAt || !form.maintenanceEndAt) {
      setError("Vui lòng nhập thời gian bắt đầu và kết thúc bảo trì.");
      return;
    }
    if (!form.maintenanceMessage.trim()) {
      setError("Vui lòng nhập thông báo bảo trì.");
      return;
    }
    if (!note) {
      setError("Vui lòng nhập ghi chú xác nhận bảo trì.");
      return;
    }
    setBusy("maintenance");
    setError("");
    setNotice("");
    try {
      const result = await activateAdminMaintenance({
        startAt: form.maintenanceStartAt,
        endAt: form.maintenanceEndAt,
        message: form.maintenanceMessage.trim(),
        note,
      });
      setSettings(result);
      setForm(result.values);
      setMaintenanceNote("");
      setNotice("Đã kích hoạt lịch bảo trì. Hệ thống không tự hủy đội hoặc lượt đặt đã xác nhận.");
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể kích hoạt bảo trì.");
    } finally {
      setBusy("");
    }
  }

  return (
    <AdminLayout title="Cài đặt hệ thống" description="Thông tin chung, bảo trì và chính sách vận hành SportSync. Thay đổi chỉ áp dụng sau khi được xác nhận.">
      <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải cài đặt hệ thống...</AdminLoading>
      ) : !form || !settings ? (
        error ? null : <AdminLoading>Chưa có cấu hình hệ thống.</AdminLoading>
      ) : (
        <>
          {settings.draft && (
            <p className="w-full rounded-xl border border-warning-100 bg-warning-50 px-4 py-3 text-xs font-medium leading-relaxed text-warning-800">
              Đang hiển thị bản nháp chưa áp dụng. Lưu bản nháp hoặc xác nhận áp dụng để thay đổi cấu hình đang chạy.
            </p>
          )}
          <section className="flex w-full max-w-[960px] flex-col gap-5">
            <div className={cardClass}>
              <h2 className="text-heading-3 font-heading-3 text-default-font">Thông tin chung</h2>
              <p className="text-caption text-subtext-color">Thông tin hiển thị trên website và kênh hỗ trợ người dùng.</p>
              <label className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 mobile:grid-cols-1">
                <span className="text-body-bold text-default-font">Tên hệ thống</span>
                <input className={inputClass} type="text" maxLength={120} value={form.systemName} onChange={(event) => setForm(set(form, "systemName", event.target.value))} placeholder="Tên hiển thị" />
              </label>
              <label className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 mobile:grid-cols-1">
                <span className="text-body-bold text-default-font">Email hỗ trợ</span>
                <input className={inputClass} type="email" maxLength={255} value={form.supportEmail} onChange={(event) => setForm(set(form, "supportEmail", event.target.value))} placeholder="Nhập email hỗ trợ" />
              </label>
              <label className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 mobile:grid-cols-1">
                <span className="text-body-bold text-default-font">Số điện thoại hỗ trợ</span>
                <input className={inputClass} type="tel" maxLength={30} value={form.supportPhone} onChange={(event) => setForm(set(form, "supportPhone", event.target.value))} placeholder="Nhập số điện thoại hỗ trợ" />
              </label>
              <p className="text-caption text-subtext-color">Phạm vi: Đà Nẵng · Múi giờ: Asia/Ho_Chi_Minh · Bóng đá, Cầu lông, Pickleball.</p>
            </div>

            <div className={cardClass}>
              <h2 className="text-heading-3 font-heading-3 text-default-font">Bảo trì hệ thống</h2>
              <p className="text-caption text-subtext-color">Lập nội dung và thời gian thông báo trước khi bảo trì. Không tự hủy đội hoặc lượt đặt đã xác nhận.</p>
              <label className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 mobile:grid-cols-1">
                <span className="text-body-bold text-default-font">Thời gian bắt đầu dự kiến</span>
                <input className={inputClass} type="datetime-local" value={toVietnamLocal(form.maintenanceStartAt)} onChange={(event) => setForm(set(form, "maintenanceStartAt", fromVietnamLocal(event.target.value)))} />
              </label>
              <label className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 mobile:grid-cols-1">
                <span className="text-body-bold text-default-font">Thời gian kết thúc dự kiến</span>
                <input className={inputClass} type="datetime-local" value={toVietnamLocal(form.maintenanceEndAt)} onChange={(event) => setForm(set(form, "maintenanceEndAt", fromVietnamLocal(event.target.value)))} />
              </label>
              <span className={`text-caption-bold ${settings.maintenanceActive ? "text-warning-800" : "text-default-font"}`}>
                {settings.maintenanceActive ? "Đã lên lịch bảo trì" : "Chưa lên lịch bảo trì"}
                {form.maintenanceStartAt && form.maintenanceEndAt ? ` · ${formatVietnamDateTime(form.maintenanceStartAt)} – ${formatVietnamDateTime(form.maintenanceEndAt)}` : ""}
              </span>
              <label className="flex w-full flex-col gap-2">
                <span className="text-body-bold text-default-font">Thông báo hiển thị cho người dùng</span>
                <textarea className={`${inputClass} min-h-[100px]`} maxLength={2000} value={form.maintenanceMessage} onChange={(event) => setForm(set(form, "maintenanceMessage", event.target.value))} placeholder="Nhập lý do bảo trì và hướng dẫn liên hệ" />
              </label>
              <p className="text-caption text-subtext-color">Cần xác nhận riêng trước khi kích hoạt. Các lịch đã xác nhận và giao dịch đang xử lý phải được bảo toàn.</p>
              <input className={smallInputClass} maxLength={500} value={maintenanceNote} onChange={(event) => setMaintenanceNote(event.target.value)} placeholder="Ghi chú xác nhận bảo trì" />
              <div>
                <button type="button" disabled={!!busy} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50" onClick={() => void activateMaintenance()}>
                  {busy === "maintenance" ? "Đang xử lý..." : "Xác nhận kích hoạt lịch bảo trì"}
                </button>
              </div>
            </div>

            <div className={cardClass}>
              <h2 className="text-heading-3 font-heading-3 text-default-font">Quy tắc đặt sân &amp; đội</h2>
              <p className="text-caption text-subtext-color">Để trống nghĩa là chưa cấu hình, không phải giá trị bằng 0.</p>
              <label className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 mobile:grid-cols-1">
                <span className="text-body-bold text-default-font">Thời hạn thanh toán (phút)</span>
                <input className={inputClass} type="number" min={1} max={1440} value={form.paymentTimeoutMinutes ?? ""} onChange={(event) => setForm(set(form, "paymentTimeoutMinutes", toNumberOrNull(event.target.value)))} placeholder="Chưa cấu hình" />
              </label>
              <label className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 mobile:grid-cols-1">
                <span className="text-body-bold text-default-font">Hạn rút lui trước giờ đội (giờ)</span>
                <input className={inputClass} type="number" min={0} max={720} value={form.withdrawalCutoffHours ?? ""} onChange={(event) => setForm(set(form, "withdrawalCutoffHours", toNumberOrNull(event.target.value)))} placeholder="Chưa cấu hình" />
              </label>
              <label className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 mobile:grid-cols-1">
                <span className="text-body-bold text-default-font">Hạn hủy đặt sân trước giờ bắt đầu (giờ)</span>
                <input className={inputClass} type="number" min={0} max={720} value={form.bookingCancelCutoffHours ?? ""} onChange={(event) => setForm(set(form, "bookingCancelCutoffHours", toNumberOrNull(event.target.value)))} placeholder="Chưa cấu hình" />
              </label>
              <label className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 mobile:grid-cols-1">
                <span className="text-body-bold text-default-font">Phí đăng tin tìm người SOS (đ/lần)</span>
                <input className={inputClass} type="number" min={0} max={1000000} step={1000} value={form.sosPostingFee} onChange={(event) => setForm(set(form, "sosPostingFee", Number(event.target.value)))} />
              </label>
              <p className="text-caption text-subtext-color">Mặc định 10.000đ. Đặt 0đ để miễn phí; mức mới chỉ áp dụng cho tin SOS đăng sau khi xác nhận cấu hình.</p>
              <label className="flex w-full flex-col gap-2">
                <span className="text-body-bold text-default-font">Chính sách hủy đội &amp; hoàn tiền</span>
                <textarea className={`${inputClass} min-h-[100px]`} maxLength={5000} value={form.cancellationPolicy} onChange={(event) => setForm(set(form, "cancellationPolicy", event.target.value))} placeholder="Nhập điều kiện, thời hạn, cách tính và các ngoại lệ đã được phê duyệt" />
              </label>
              <p className="text-caption text-subtext-color">Hoàn tiền theo từng khoản thực đóng. Không ghi nhận thành công trước xác nhận của đối tác thanh toán; không áp dụng ngược chính sách mới cho giao dịch cũ.</p>
            </div>

            <div className={cardClass}>
              <h2 className="text-heading-3 font-heading-3 text-default-font">Lưu thay đổi</h2>
              <p className="text-caption text-subtext-color">Lưu bản nháp không thay đổi hoạt động hệ thống. Bảo trì và chính sách mới cần kiểm tra hợp lệ, ngày hiệu lực và xác nhận trước khi áp dụng.</p>
              {settings.lastAppliedAt && (
                <p className="text-caption text-neutral-600">
                  Áp dụng gần nhất: {formatVietnamDateTime(settings.lastAppliedAt)}{settings.lastApplyNote ? ` · ${settings.lastApplyNote}` : ""}
                </p>
              )}
              <input className={smallInputClass} maxLength={500} value={applyNote} onChange={(event) => setApplyNote(event.target.value)} placeholder="Ghi chú xác nhận áp dụng" />
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={!!busy} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50" onClick={() => void saveDraft()}>
                  {busy === "draft" ? "Đang lưu..." : "Lưu bản nháp"}
                </button>
                <button type="button" disabled={!!busy} className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50" onClick={() => void applySettings()}>
                  {busy === "apply" ? "Đang xử lý..." : "Xác nhận & áp dụng cấu hình"}
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </AdminLayout>
  );
}
