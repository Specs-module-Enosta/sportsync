import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { resetPassword } from "@/lib/auth-api";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Button } from "@/ui/components/Button";
import { PasswordToggleButton } from "@/ui/components/PasswordToggleButton";

type ResetLocationState = { email?: unknown; notice?: unknown };

export default function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialEmail = (location.state as ResetLocationState | null)?.email;
  const initialNotice = (location.state as ResetLocationState | null)?.notice;
  const [email, setEmail] = useState(typeof initialEmail === "string" ? initialEmail : "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (password !== confirmation) {
      setError("Hai mật khẩu mới không trùng nhau.");
      return;
    }
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError("Mật khẩu phải có ít nhất 8 ký tự và tối đa 72 byte.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await resetPassword(email.trim(), code, password);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể đặt lại mật khẩu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen w-full flex-col items-center px-5 py-8">
      <div className="flex w-full max-w-[420px] flex-col gap-6">
        <BrandLogo onClick={() => navigate("/")} />
        <div>
          <h1 className="text-heading-1 font-heading-1 text-default-font">Đặt lại mật khẩu</h1>
          <p className="mt-2 text-body text-subtext-color">
            Nhập mã OTP trong email và tạo mật khẩu mới.
          </p>
        </div>
        {typeof initialNotice === "string" && <p role="status" className="text-body text-success-700">{initialNotice}</p>}
        {saved ? (
          <section role="status" className="flex flex-col gap-4 rounded-xl bg-success-50 p-5">
            <p>Mật khẩu đã được đặt lại. Vui lòng đăng nhập lại.</p>
            <Button onClick={() => navigate("/dang-nhap", { replace: true })}>Đăng nhập</Button>
          </section>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <label htmlFor="reset-email" className="flex flex-col gap-1 text-body-bold font-body-bold">
              Email
              <input id="reset-email" type="email" autoComplete="email" required value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="rounded-xl border border-neutral-border bg-white px-3.5 py-3 font-normal" />
            </label>
            <label htmlFor="reset-code" className="flex flex-col gap-1 text-body-bold font-body-bold">
              Mã OTP
              <input id="reset-code" type="text" inputMode="numeric" autoComplete="one-time-code"
                required pattern="[0-9]{6}" maxLength={6} value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Nhập mã 6 chữ số"
                className="rounded-xl border border-neutral-border bg-white px-3.5 py-3 font-normal" />
            </label>
            {[{ id: "reset-password", label: "Mật khẩu mới", value: password, set: setPassword },
              { id: "reset-confirmation", label: "Xác nhận mật khẩu mới", value: confirmation, set: setConfirmation }]
              .map((field) => (
                <label key={field.id} htmlFor={field.id} className="flex flex-col gap-1 text-body-bold font-body-bold">
                  {field.label}
                  <span className="flex items-center rounded-xl border border-neutral-border bg-white pr-2">
                    <input id={field.id} type={visible ? "text" : "password"} autoComplete="new-password"
                      minLength={8} required value={field.value} onChange={(event) => field.set(event.target.value)}
                      className="min-w-0 grow bg-transparent px-3.5 py-3 font-normal outline-none" />
                    {field.id === "reset-password" && (
                      <PasswordToggleButton visible={visible} onToggle={() => setVisible((value) => !value)} />
                    )}
                  </span>
                </label>
              ))}
            {error && <p role="alert" className="text-body text-error-700">{error}</p>}
            <Button type="submit" disabled={busy}>
              {busy ? "Đang lưu…" : "Lưu mật khẩu mới"}
            </Button>
          </form>
        )}
        <Link to="/quen-mat-khau" state={{ email }} className="text-center text-brand-700 underline">Gửi lại mã OTP</Link>
      </div>
    </main>
  );
}
