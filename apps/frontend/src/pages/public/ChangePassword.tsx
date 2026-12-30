import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { changePassword } from "@/lib/auth-api";
import { Button } from "@/ui/components/Button";
import { PasswordToggleButton } from "@/ui/components/PasswordToggleButton";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (password !== confirmation) { setError("Hai mật khẩu mới không trùng nhau."); return; }
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError("Mật khẩu phải có ít nhất 8 ký tự và tối đa 72 byte."); return;
    }
    setBusy(true);
    setError("");
    try {
      await changePassword(current, password);
      setCurrent(""); setPassword(""); setConfirmation("");
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể đổi mật khẩu.");
    } finally { setBusy(false); }
  }
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col gap-5 px-5 py-12">
      <h1 className="text-heading-1 font-heading-1">Đổi mật khẩu</h1>
      <p className="text-body text-subtext-color">Sau khi đổi mật khẩu, tất cả phiên đăng nhập sẽ kết thúc.</p>
      {saved ? <section role="status" className="flex flex-col gap-4 rounded-xl bg-success-50 p-5">
        <p>Đã đổi mật khẩu. Vui lòng đăng nhập lại.</p>
        <Button onClick={() => navigate("/dang-nhap", { replace: true })}>Đăng nhập</Button>
      </section> : <form onSubmit={submit} className="flex flex-col gap-4">
        {[
          { id: "current", label: "Mật khẩu hiện tại", value: current, set: setCurrent, auto: "current-password" },
          { id: "new", label: "Mật khẩu mới", value: password, set: setPassword, auto: "new-password" },
          { id: "confirm", label: "Xác nhận mật khẩu mới", value: confirmation, set: setConfirmation, auto: "new-password" },
        ].map((field) => <label key={field.id} className="flex flex-col gap-2 font-semibold">
          {field.label}
          <span className="flex rounded-lg border border-neutral-border pr-2">
            <input type={visible ? "text" : "password"} autoComplete={field.auto} value={field.value}
              onChange={(event) => field.set(event.target.value)} required minLength={field.id === "current" ? 1 : 8}
              className="min-w-0 grow rounded-lg p-3 font-normal" />
            <PasswordToggleButton visible={visible} onToggle={() => setVisible((value) => !value)} />
          </span>
        </label>)}
        {error && <p role="alert" className="text-error-700">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Đang lưu…" : "Đổi mật khẩu"}</Button>
      </form>}
      <Link to="/" className="text-brand-700 underline">Về trang chủ</Link>
    </main>
  );
}
