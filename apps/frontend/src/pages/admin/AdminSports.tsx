import { useEffect, useState } from "react";
import { getAdminSports, updateAdminSport, type AdminSport } from "@/lib/admin-api";
import AdminLayout from "./AdminLayout";
import { AdminFeedback, AdminLoading, cardClass, smallInputClass } from "./AdminUi";

type Draft = Record<string, { defaultDepositAmount: string; holdMinutes: string; cutoffMinutes: string; settlementTimeoutMinutes: string }>;

function toDraft(sport: AdminSport) {
  return {
    defaultDepositAmount: sport.defaultDepositAmount == null ? "" : String(sport.defaultDepositAmount),
    holdMinutes: sport.holdMinutes == null ? "" : String(sport.holdMinutes),
    cutoffMinutes: sport.cutoffMinutes == null ? "" : String(sport.cutoffMinutes),
    settlementTimeoutMinutes: sport.settlementTimeoutMinutes == null ? "" : String(sport.settlementTimeoutMinutes),
  };
}

const FIELDS: Array<{ key: keyof Draft[string]; label: string; hint: string }> = [
  { key: "defaultDepositAmount", label: "Tiền cọc mặc định (VND)", hint: "Số nguyên dương" },
  { key: "holdMinutes", label: "Thời gian giữ chỗ (phút)", hint: "Hết hạn thì trả chỗ" },
  { key: "cutoffMinutes", label: "Hạn chót đăng ký (phút)", hint: "Trước giờ chơi" },
  { key: "settlementTimeoutMinutes", label: "Hạn quyết toán (phút)", hint: "Thời hạn chốt kết quả" },
];

export default function AdminSports() {
  const [sports, setSports] = useState<AdminSport[]>([]);
  const [drafts, setDrafts] = useState<Draft>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const [busyCode, setBusyCode] = useState("");
  const loading = loadedKey !== reload;

  useEffect(() => {
    const controller = new AbortController();
    getAdminSports(controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setSports(list);
        setDrafts(Object.fromEntries(list.map((sport) => [sport.code, toDraft(sport)])));
        setError("");
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải cấu hình môn thể thao.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(reload); });
    return () => controller.abort();
  }, [reload]);

  function updateField(code: string, field: keyof Draft[string], value: string) {
    setDrafts((current) => ({
      ...current,
      [code]: {
        ...(current[code] ?? toDraft({ code, id: 0, name: "", isActive: true, defaultDepositAmount: null, holdMinutes: null, cutoffMinutes: null, settlementTimeoutMinutes: null })),
        [field]: value,
      },
    }));
  }

  async function save(sport: AdminSport) {
    const draft = drafts[sport.code];
    if (!draft) return;
    const payload: { defaultDepositAmount?: number; holdMinutes?: number; cutoffMinutes?: number; settlementTimeoutMinutes?: number } = {};
    for (const field of FIELDS) {
      const text = draft[field.key].trim();
      if (text === "") continue;
      const value = Number(text);
      if (!Number.isInteger(value) || value <= 0) {
        setError(`${sport.name}: ${field.label} phải là số nguyên dương.`);
        return;
      }
      payload[field.key] = value;
    }
    if (Object.keys(payload).length === 0) {
      setError("Cần nhập ít nhất một tham số để lưu.");
      return;
    }
    setBusyCode(sport.code);
    setError("");
    setNotice("");
    try {
      await updateAdminSport(sport.code, payload);
      setNotice(`Đã lưu cấu hình cho ${sport.name}.`);
      setReload((key) => key + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể lưu cấu hình môn thể thao.");
    } finally {
      setBusyCode("");
    }
  }

  return (
    <AdminLayout title="Cấu hình môn thể thao" description="Điều chỉnh tiền cọc mặc định, thời gian giữ chỗ và hạn chót cho từng môn. Thay đổi chỉ áp dụng cho lượt tạo mới.">
      <AdminFeedback error={error} notice={notice} onRetry={() => { setError(""); setReload((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải cấu hình môn thể thao...</AdminLoading>
      ) : sports.length === 0 ? (
        <AdminLoading>Chưa có môn thể thao.</AdminLoading>
      ) : (
        <div className="grid w-full grid-cols-3 gap-4 mobile:grid-cols-1">
          {sports.map((sport) => {
            const draft = drafts[sport.code];
            if (!draft) return null;
            return (
              <article key={sport.code} className={cardClass}>
                <div className="flex w-full items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-neutral-900">{sport.name}</h2>
                    <p className="mt-0.5 text-xs text-neutral-500">Mã: {sport.code}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${sport.isActive ? "bg-success-50 text-success-800" : "bg-neutral-100 text-neutral-600"}`}>
                    {sport.isActive ? "Đang hoạt động" : "Đang tắt"}
                  </span>
                </div>

                <div className="flex w-full flex-col gap-3">
                  {FIELDS.map((field) => (
                    <label key={field.key} className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-700">
                      <span className="flex items-center justify-between gap-2">
                        {field.label}
                        <span className="text-[10px] font-normal text-neutral-400">{field.hint}</span>
                      </span>
                      <input
                        className={smallInputClass}
                        type="number"
                        min={1}
                        value={draft[field.key]}
                        onChange={(event) => updateField(sport.code, field.key, event.target.value)}
                      />
                    </label>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={!!busyCode}
                  className="w-full rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
                  onClick={() => void save(sport)}
                >
                  {busyCode === sport.code ? "Đang lưu..." : "Lưu cấu hình"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
