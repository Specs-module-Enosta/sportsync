import type { AppEnv } from "../../../types.js";
import { AppError } from "../../../errors.js";

export type OtpPurpose = "signup" | "password_reset";

export function constantTimeEqual(left: string, right: string): boolean {
    if (left.length !== right.length) return false;
    let difference = 0;
    for (let index = 0; index < left.length; index += 1) {
        difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
    }
    return difference === 0;
}

export function generateOtp(): string {
    const range = Math.floor(0x1_0000_0000 / 1_000_000) * 1_000_000;
    const value = new Uint32Array(1);
    do {
        crypto.getRandomValues(value);
    } while (value[0]! >= range);
    return String(value[0]! % 1_000_000).padStart(6, "0");
}

export async function hashEmailOtp(
    email: string,
    purpose: OtpPurpose,
    code: string,
    secret: string,
): Promise<string> {
    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"],
    );
    const input = `sportsync:email-otp:v1:${purpose}:${email}:${code}`;
    const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(input));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function sendOtpEmail(
    env: AppEnv["Bindings"],
    email: string,
    code: string,
    purpose: OtpPurpose,
): Promise<void> {
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
        throw new AppError(503, "Dịch vụ gửi email chưa được cấu hình.");
    }
    let response: Response;
    try {
        response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            signal: AbortSignal.timeout(10_000),
            headers: {
                Authorization: `Bearer ${env.RESEND_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: env.EMAIL_FROM,
                to: [email],
                subject: purpose === "signup" ? "Mã xác minh SportSync" : "Mã đặt lại mật khẩu SportSync",
                text: `Mã xác minh của bạn là ${code}. Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu mã này, hãy bỏ qua email.`,
            }),
        });
    } catch {
        throw new AppError(502, "Không thể gửi email xác minh. Vui lòng thử lại sau.");
    }
    if (!response.ok) {
        throw new AppError(502, "Không thể gửi email xác minh. Vui lòng thử lại sau.");
    }
}
