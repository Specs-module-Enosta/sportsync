"use client";

import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Button } from "@/ui/components/Button";
import { PasswordToggleButton } from "@/ui/components/PasswordToggleButton";
import { signIn } from "@/lib/auth-api";

function SignIn() {
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state && typeof location.state === "object" &&
    "notice" in location.state && typeof location.state.notice === "string"
    ? location.state.notice : "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const user = await signIn(email.trim(), password);
      const next = new URLSearchParams(location.search).get("next");
      const playerNext = next?.startsWith("/chi-tiet-san?") && !next.startsWith("//") ? next
        : next?.startsWith("/tao-doi-") && !next.startsWith("//") ? next : null;
      const ownerNext = next?.startsWith("/doi-tac/") && !next.startsWith("//") ? next : null;
      navigate(user.role === "VENUE_OWNER" ? ownerNext ?? "/doi-tac/tong-quan" :
        user.role === "ADMIN" ? "/quan-tri/tong-quan" : playerNext ?? "/kham-pha-doi", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Đăng nhập thất bại. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="flex w-full items-start bg-white min-h-full font-['Be_Vietnam_Pro'] mobile:flex-col"
    >
      <main
        className="min-h-[800px] grid w-full grid-cols-2 items-stretch mobile:min-h-[0px] mobile:flex-none mobile:grid-cols-1"
      >
        <section
          className="flex flex-col items-start gap-8 bg-neutral-950 px-14 py-10 text-white mobile:px-5 mobile:py-6"
        >
          <BrandLogo tone="dark" size="md" onClick={() => navigate("/")} />
          <div
            className="flex w-full max-w-[576px] flex-col items-start gap-5 my-auto mobile:hidden"
          >
            <p
              className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-accent-300"
            >
              Cộng đồng thể thao · Đà Nẵng
            </p>
            <h1
              className="w-full font-['Be_Vietnam_Pro'] text-[48px] font-[700] leading-[60px] text-white mobile:text-[36px] mobile:leading-[45px] mobile:tracking-normal"
            >
              Ra sân cùng nhau. Vui hơn mỗi trận.
            </h1>
            <p
              className="w-full font-['Be_Vietnam_Pro'] text-[16px] font-[400] leading-[28px] text-neutral-300"
            >
              Tìm bạn chơi cùng môn, khám phá đội gần bạn và theo dõi những buổi
              chơi của mình.
            </p>
          </div>
          <div
            className="w-full gap-3 grid grid-cols-3 mt-auto items-stretch mobile:hidden mobile:items-stretch"
          >
            <div
              className="flex items-start rounded-2xl px-4 py-4 border border-white/10 bg-white/5"
            >
              <p
                className="self-stretch font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[21px] text-white"
              >
                Tìm đội phù hợp
              </p>
            </div>
            <div
              className="flex items-start rounded-2xl px-4 py-4 border border-white/10 bg-white/5"
            >
              <p
                className="self-stretch font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[21px] text-white"
              >
                Gặp người chơi mới
              </p>
            </div>
            <div
              className="flex items-start rounded-2xl px-4 py-4 border border-white/10 bg-white/5"
            >
              <p
                className="self-stretch font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[21px] text-white"
              >
                Giữ lịch ra sân
              </p>
            </div>
          </div>
        </section>
        <section
          className="flex grow shrink-0 basis-0 flex-col items-center justify-center px-12 py-12 mobile:px-5 mobile:py-8"
        >
          <div
            className="flex w-full max-w-[420px] flex-col items-start gap-6"
          >
            <h2
              className="w-full text-heading-2 font-heading-2 text-default-font"
            >
              Đăng nhập SportSync
            </h2>
            <p
              className="w-full text-body font-body text-neutral-600"
            >
              Tiếp tục quản lý lịch chơi và các lượt đặt sân của bạn.
            </p>
            {notice && <p role="status" className="w-full text-body text-success-700">{notice}</p>}
            <form onSubmit={submit} className="flex w-full flex-col items-start gap-5">
              <div
                className="flex w-full flex-col items-start gap-2"
              >
                <label htmlFor="sign-in-email"
                  className="w-full text-body-bold font-body-bold text-default-font"
                >
                  Email
                </label>
                <input
                  id="sign-in-email"
                  className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3] focus:border-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600"
                  placeholder="Nhập email của bạn"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  type="email"
                  autoComplete="email"
                  required
                />
              </div>
              <div
                className="flex w-full flex-col items-start gap-2"
              >
                <div
                  className="flex w-full items-center justify-between gap-3"
                >
                  <label htmlFor="sign-in-password"
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Mật khẩu
                  </label>
                  <Link to="/quen-mat-khau" className="text-caption font-caption text-brand-700 underline hover:text-brand-800">
                    Quên mật khẩu?
                  </Link>
                </div>
                <div className="flex w-full items-center rounded-md border border-solid border-neutral-300 bg-white pr-2 focus-within:border-brand-600 focus-within:outline-2 focus-within:outline-brand-600">
                  <input
                    id="sign-in-password"
                    className="min-w-0 grow bg-transparent px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                  />
                  <PasswordToggleButton
                    visible={showPassword}
                    onToggle={() => setShowPassword((value) => !value)}
                  />
                </div>
              </div>
              {error && <p role="alert" className="text-sm text-error-700">{error}</p>}
              <Button
                className="h-12 w-full flex-none"
                type="submit"
                disabled={busy}
              >
                {busy ? "Đang đăng nhập…" : "Đăng nhập"}
              </Button>
            </form>
            <div
              className="flex w-full flex-wrap items-center justify-center gap-2"
            >
              <span
                className="text-body font-body text-neutral-600"
              >
                Chưa có tài khoản?
              </span>
              <span
                className="text-body-bold font-body-bold text-brand-700 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/dang-ky"); }}
              >
                Đăng ký ngay
              </span>
            </div>
            <Button
              className="h-10 w-full flex-none"
              variant="ghost"
              onClick={(e) => { e.stopPropagation(); navigate("/"); }}
            >
              Về trang chủ
            </Button>
            <p
              className="text-caption font-caption text-neutral-600"
            >
              Đăng nhập bằng tài khoản người chơi, đối tác hoặc quản trị viên.
              Quyền truy cập được máy chủ kiểm tra.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default SignIn;
