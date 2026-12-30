"use client";

import React, { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { PasswordToggleButton } from "@/ui/components/PasswordToggleButton";
import { resetPassword } from "@/lib/auth-api";

function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state;
  const stateEmail = state && typeof state === "object" && "email" in state && typeof state.email === "string"
    ? state.email : "";
  const notice = state && typeof state === "object" && "notice" in state && typeof state.notice === "string"
    ? state.notice : "";
  const [email, setEmail] = useState(stateEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (password !== confirmation) {
      setError("Hai mật khẩu không trùng nhau.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await resetPassword(email.trim(), code, password);
      navigate("/dang-nhap", {
        replace: true,
        state: { notice: "Mật khẩu đã được đặt lại. Vui lòng đăng nhập bằng mật khẩu mới." },
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể đặt lại mật khẩu. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="flex h-full w-full bg-default-background items-stretch mobile:flex-col"
    >
      <div
        className="flex grow shrink-0 basis-0 flex-col items-start justify-between self-stretch bg-neutral-900 px-14 py-12 gap-10 mobile:hidden"
        data-layer-name="Brand Panel"
      >
        <BrandLogo tone="dark" size="md" onClick={() => navigate("/")} />
        <div
          className="flex flex-col items-start gap-6 w-full"
        >
          <span
            className="text-display font-display text-white"
          >
            Kết nối đam mê – Đồng hành mọi trận đấu.
          </span>
          <span
            className="text-body font-body text-neutral-300"
          >
            Tìm đội Cầu lông, Pickleball và Bóng đá phù hợp trình độ, giữ chỗ và
            thanh toán ngay trên SportSync.
          </span>
          <img
            className="h-80 w-full flex-none rounded-lg object-cover"
            src="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80&auto=format&fit=crop"
          />
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="badminton">
            Cầu lông
          </Badge>
          <Badge variant="pickleball">
            Pickleball
          </Badge>
          <Badge variant="football">
            Bóng đá
          </Badge>
        </div>
      </div>
      <div
        className="flex min-h-[900px] grow shrink-0 basis-0 flex-col items-center justify-center gap-6 px-12 py-12 mobile:min-h-[0px] mobile:flex-none mobile:justify-start mobile:px-5 mobile:py-8"
        data-layer-name="Form Side"
      >
        <div className="hidden w-full items-center mobile:flex" data-layer-name="Mobile Logo">
          <BrandLogo onClick={() => navigate("/")} />
        </div>
        <div
          className="flex w-full max-w-[420px] flex-col items-start gap-6"
          data-layer-name="Form"
        >
          <div
            className="flex w-full flex-col items-start gap-1"
          >
            <h1
              className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Đặt lại mật khẩu
            </h1>
            <span className="text-body font-body text-subtext-color">
              Nhập mã xác minh trong email và tạo mật khẩu mới.
            </span>
          </div>
          {notice && <p role="status" className="w-full text-body text-success-700">{notice}</p>}
          <form onSubmit={submit} className="flex w-full flex-col items-start gap-4" data-layer-name="Fields">
            <label htmlFor="reset-email" className="flex w-full flex-col gap-1 text-body-bold font-body-bold text-default-font">
              Email
              <input id="reset-email" className="h-11 w-full rounded-md border border-solid border-neutral-border bg-white px-3 font-normal outline-none focus-visible:outline-2 focus-visible:outline-brand-600"
                type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label htmlFor="reset-code" className="flex w-full flex-col gap-1 text-body-bold font-body-bold text-default-font">
              Mã xác minh
              <input id="reset-code" className="h-11 w-full rounded-md border border-solid border-neutral-border bg-white px-3 font-normal tracking-[0.3em] outline-none focus-visible:outline-2 focus-visible:outline-brand-600"
                inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
            </label>
            <label htmlFor="reset-password" className="flex w-full flex-col gap-1 text-body-bold font-body-bold text-default-font">
              Mật khẩu mới
              <div className="flex h-11 w-full items-center rounded-md border border-solid border-neutral-border bg-white pr-2 focus-within:outline-2 focus-within:outline-brand-600">
                <input id="reset-password" className="min-w-0 grow bg-transparent px-3 font-normal outline-none"
                  type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required
                  value={password} onChange={(event) => setPassword(event.target.value)} />
                <PasswordToggleButton visible={showPassword} onToggle={() => setShowPassword((value) => !value)} />
              </div>
            </label>
            <label htmlFor="reset-confirmation" className="flex w-full flex-col gap-1 text-body-bold font-body-bold text-default-font">
              Xác nhận mật khẩu mới
              <div className="flex h-11 w-full items-center rounded-md border border-solid border-neutral-border bg-white pr-2 focus-within:outline-2 focus-within:outline-brand-600">
                <input id="reset-confirmation" className="min-w-0 grow bg-transparent px-3 font-normal outline-none"
                  type={showConfirmation ? "text" : "password"} autoComplete="new-password" minLength={8} required
                  value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
                <PasswordToggleButton visible={showConfirmation} onToggle={() => setShowConfirmation((value) => !value)} />
              </div>
            </label>
            {error && <p role="alert" className="w-full text-body text-error-700">{error}</p>}
            <Button className="h-12 w-full flex-none" type="submit" size="large" disabled={busy}>
              {busy ? "Đang cập nhật…" : "Lưu mật khẩu mới"}
            </Button>
          </form>
          <div
            className="flex w-full items-center justify-center"
          >
            <Link to="/quen-mat-khau" state={{ email }} className="text-body-bold font-body-bold text-brand-600 hover:underline">
              Gửi lại mã
            </Link>
            <span className="mx-2 text-subtext-color">·</span>
            <Link to="/dang-nhap" className="text-body-bold font-body-bold text-brand-600 hover:underline">
              Quay lại đăng nhập
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
