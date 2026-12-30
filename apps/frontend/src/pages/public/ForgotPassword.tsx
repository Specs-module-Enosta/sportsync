"use client";

import React, { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { sendPasswordResetOtp } from "@/lib/auth-api";

function ForgotPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const stateEmail = location.state && typeof location.state === "object" &&
    "email" in location.state && typeof location.state.email === "string"
    ? location.state.email : "";
  const [email, setEmail] = useState(stateEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await sendPasswordResetOtp(email.trim());
      navigate("/dat-lai-mat-khau", {
        state: {
          email: email.trim(),
          notice: "Nếu tài khoản tồn tại, mã xác minh sẽ được gửi đến email.",
        },
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể gửi mã đặt lại mật khẩu.");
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
              Quên mật khẩu
            </h1>
            <span className="text-body font-body text-subtext-color">
              Nhập email đã đăng ký. Nếu tài khoản tồn tại, chúng tôi sẽ gửi mã xác minh.
            </span>
          </div>
          <form onSubmit={submit} className="flex w-full flex-col items-start gap-4">
            <label htmlFor="forgot-email" className="flex w-full flex-col gap-1 text-body-bold font-body-bold text-default-font">
              Email
              <input
                id="forgot-email"
                className="h-11 w-full rounded-md border border-solid border-neutral-border bg-default-background px-3 text-body font-body font-normal text-default-font outline-none placeholder:text-[#a3a3a3] focus-visible:outline-2 focus-visible:outline-brand-600"
                placeholder="ban@email.com"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            {error && <p role="alert" className="w-full text-body text-error-700">{error}</p>}
            <Button className="h-12 w-full flex-none" type="submit" size="large" disabled={busy}>
              {busy ? "Đang gửi mã…" : "Gửi mã xác minh"}
            </Button>
          </form>
          <div
            className="flex w-full items-center justify-center gap-1"
          >
            <span
              className="text-body font-body text-subtext-color"
            >
              Đã nhớ mật khẩu?
            </span>
            <Link to="/dang-nhap" className="text-body-bold font-body-bold text-brand-600 hover:underline">
              Quay lại đăng nhập
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
