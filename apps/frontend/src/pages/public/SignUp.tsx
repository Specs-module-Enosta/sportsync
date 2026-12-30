import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Button } from "@/ui/components/Button";
import { PasswordToggleButton } from "@/ui/components/PasswordToggleButton";
import { sendSignupOtp, signUp, type SignUpRole } from "@/lib/auth-api";

export default function SignUp() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<SignUpRole>("PLAYER");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [consent, setConsent] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const trimmedName = displayName.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName) {
      setError("Vui lòng nhập họ và tên.");
      return;
    }
    if (!/^[a-z][a-z0-9_]{2,29}$/i.test(username.trim())) {
      setError("Tên đăng nhập gồm 3–30 ký tự, bắt đầu bằng chữ cái, chỉ dùng chữ không dấu, số và dấu gạch dưới.");
      return;
    }
    const canonicalPhone = trimmedPhone.replace(/[\s()-]/g, "").replace(/^(?:\+84|0084)/, "0");
    if (!/^0[35789]\d{8}$/.test(canonicalPhone)) {
      setError("Vui lòng nhập số di động Việt Nam hợp lệ (10 chữ số, hoặc đầu +84).");
      return;
    }
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError("Mật khẩu phải có ít nhất 8 ký tự và tối đa 72 byte.");
      return;
    }
    if (password !== confirmation) {
      setError("Hai mật khẩu không trùng nhau.");
      return;
    }
    if (!consent) {
      setError("Vui lòng đồng ý với điều khoản trước khi đăng ký.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (!otpSent) {
        await sendSignupOtp(email.trim());
        setOtpSent(true);
        setNotice("Nếu email có thể sử dụng, mã xác minh sẽ được gửi đến hộp thư.");
        return;
      }
      const account = await signUp(email.trim(), password, role, verificationCode, {
        displayName: trimmedName, phone: canonicalPhone, username: username.trim().toLowerCase(),
      });
      navigate(account.role === "VENUE_OWNER" ? "/doi-tac/tong-quan" : "/kham-pha-doi", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tạo tài khoản. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full w-full bg-default-background mobile:flex-col">
      <aside className="flex grow basis-0 flex-col justify-between gap-10 bg-neutral-900 px-14 py-12 text-white mobile:px-5 mobile:py-6">
        <BrandLogo tone="dark" size="md" onClick={() => navigate("/")} />
        <div className="flex flex-col gap-5">
          <h1 className="text-display font-display">Kết nối đam mê – Đồng hành mọi trận đấu.</h1>
          <p className="text-body font-body text-neutral-300">
            Tạo tài khoản người chơi để tham gia trận hoặc tài khoản chủ sân để xử lý lượt đặt tại sân của bạn.
          </p>
        </div>
        <p className="text-caption font-caption text-neutral-300">FOOTBALL · PICKLEBALL · BADMINTON</p>
      </aside>
      <main className="flex grow basis-0 items-center justify-center px-12 py-12 mobile:px-5 mobile:py-8">
        <div className="flex w-full max-w-[420px] flex-col gap-5">
          <div>
            <h2 className="text-heading-2 font-heading-2 text-default-font">Tạo tài khoản SportSync</h2>
            <p className="mt-2 text-body font-body text-subtext-color">
              Nhập thông tin và xác minh email để tạo tài khoản SportSync.
            </p>
          </div>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-body-bold font-body-bold">Đăng ký với vai trò</legend>
              <div className="grid grid-cols-2 gap-2 mobile:grid-cols-1">
                <label className="flex cursor-pointer items-start gap-3 rounded-md border border-neutral-border bg-white px-3 py-3">
                  <input type="radio" name="sign-up-role" value="PLAYER" checked={role === "PLAYER"}
                    onChange={() => setRole("PLAYER")} className="mt-1" />
                  <span><strong>Người chơi</strong><span className="block text-caption text-subtext-color">Tìm đội và tham gia trận.</span></span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-md border border-neutral-border bg-white px-3 py-3">
                  <input type="radio" name="sign-up-role" value="VENUE_OWNER" checked={role === "VENUE_OWNER"}
                    onChange={() => setRole("VENUE_OWNER")} className="mt-1" />
                  <span><strong>Chủ sân</strong><span className="block text-caption text-subtext-color">Xem và duyệt lượt đặt thuộc sân của bạn.</span></span>
                </label>
              </div>
              {role === "VENUE_OWNER" && <p className="text-caption text-subtext-color">
                Tài khoản có hiệu lực ngay. Bạn tự đăng ký cụm sân, khai báo sân và lịch trống;
                cụm sân được tự động duyệt sau khi đăng ký hợp lệ.
              </p>}
            </fieldset>
            <label htmlFor="sign-up-name" className="flex flex-col gap-1 text-body-bold font-body-bold">
              Họ và tên
              <input id="sign-up-name" type="text" autoComplete="name" required maxLength={80} value={displayName}
                placeholder="Nguyễn Văn A"
                onChange={(event) => setDisplayName(event.target.value)}
                className="rounded-xl border border-neutral-border bg-white px-3.5 py-3 font-normal placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-brand-600" />
            </label>
            <label htmlFor="sign-up-username" className="flex flex-col gap-1 text-body-bold font-body-bold">
              Tên đăng nhập
              <input id="sign-up-username" type="text" autoComplete="username" required minLength={3} maxLength={30}
                pattern="[a-zA-Z][a-zA-Z0-9_]{2,29}" value={username} onChange={(event) => setUsername(event.target.value)}
                placeholder="nguyenvana" className="rounded-xl border border-neutral-border bg-white px-3.5 py-3 font-normal" />
              <span className="text-caption font-normal text-subtext-color">3–30 ký tự; chữ không dấu, số, dấu gạch dưới; bắt đầu bằng chữ cái.</span>
            </label>
            <label htmlFor="sign-up-email" className="flex flex-col gap-1 text-body-bold font-body-bold">
              Email
              <input id="sign-up-email" type="email" autoComplete="email" required value={email}
                placeholder="ban@email.com"
                onChange={(event) => {
                  setEmail(event.target.value);
                  setOtpSent(false);
                  setVerificationCode("");
                  setNotice("");
                }}
                className="rounded-xl border border-neutral-border bg-white px-3.5 py-3 font-normal placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-brand-600" />
            </label>
            {otpSent && <label htmlFor="sign-up-code" className="flex flex-col gap-1 text-body-bold font-body-bold">
              Mã xác minh email
              <input id="sign-up-code" type="text" inputMode="numeric" autoComplete="one-time-code" required
                pattern="[0-9]{6}" maxLength={6} value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Nhập mã 6 chữ số"
                className="rounded-xl border border-neutral-border bg-white px-3.5 py-3 font-normal" />
            </label>}
            <label htmlFor="sign-up-phone" className="flex flex-col gap-1 text-body-bold font-body-bold">
              Số điện thoại
              <input id="sign-up-phone" type="tel" autoComplete="tel" required value={phone}
                placeholder="09xx xxx xxx"
                onChange={(event) => setPhone(event.target.value)}
                className="rounded-xl border border-neutral-border bg-white px-3.5 py-3 font-normal placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-brand-600" />
            </label>
            <label htmlFor="sign-up-password" className="flex flex-col gap-1 text-body-bold font-body-bold">
              Mật khẩu
              <div className="flex items-center rounded-xl border border-neutral-border bg-white pr-2 focus-within:outline-2 focus-within:outline-brand-600">
                <input id="sign-up-password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8}
                  required value={password} onChange={(event) => setPassword(event.target.value)}
                  className="min-w-0 grow bg-transparent px-3.5 py-3 font-normal outline-none" />
                <PasswordToggleButton visible={showPassword} onToggle={() => setShowPassword((v) => !v)} />
              </div>
            </label>
            <label htmlFor="sign-up-confirmation" className="flex flex-col gap-1 text-body-bold font-body-bold">
              Xác nhận mật khẩu
              <div className="flex items-center rounded-xl border border-neutral-border bg-white pr-2 focus-within:outline-2 focus-within:outline-brand-600">
                <input id="sign-up-confirmation" type={showConfirmation ? "text" : "password"} autoComplete="new-password" minLength={8}
                  required value={confirmation} onChange={(event) => setConfirmation(event.target.value)}
                  className="min-w-0 grow bg-transparent px-3.5 py-3 font-normal outline-none" />
                <PasswordToggleButton visible={showConfirmation} onToggle={() => setShowConfirmation((v) => !v)} />
              </div>
            </label>
            <label className="flex items-start gap-2 text-body font-body">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)}
                className="mt-1" required />
              <span>Tôi đồng ý với <Link to="/dieu-khoan-su-dung" target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">Điều khoản sử dụng</Link> và <Link to="/chinh-sach-bao-mat" target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">Chính sách bảo mật</Link> của SportSync.</span>
            </label>
            {notice && <p role="status" className="text-body text-success-700">{notice}</p>}
            {error && <p role="alert" className="text-body text-error-700">{error}</p>}
            <Button type="submit" size="large" disabled={busy} className="w-full">
              {busy ? "Đang xử lý…" : otpSent ? "Xác minh và tạo tài khoản" : "Gửi mã xác minh"}
            </Button>
            {otpSent && <button type="button" className="text-body text-brand-700 underline disabled:text-neutral-400"
              disabled={busy} onClick={async () => {
                setBusy(true);
                setError("");
                setNotice("");
                try {
                  await sendSignupOtp(email.trim());
                  setNotice("Nếu email có thể sử dụng, mã xác minh sẽ được gửi đến hộp thư.");
                } catch (cause) {
                  setError(cause instanceof Error ? cause.message : "Không thể gửi mã xác minh.");
                } finally {
                  setBusy(false);
                }
              }}>
              Gửi lại mã
            </button>}
          </form>
          <p className="text-body font-body text-subtext-color">
            Đã có tài khoản? <Link className="font-semibold text-brand-700 underline" to="/dang-nhap">Đăng nhập</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
