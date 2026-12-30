import type { Context } from "hono";
import { deleteCookie, setSignedCookie } from "hono/cookie";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "./auth.constants.js";
import { changePasswordSchema, emailOtpSchema, resetPasswordSchema, signInSchema, signUpSchema } from "./auth.schema.js";
import {
    changeUserPassword,
    createAccessToken,
    requireAuthSecret,
    revokeUserSession,
    sendEmailOtp,
    signInUser,
    signUpUser,
    resetPasswordByEmailOtp,
} from "./auth.service.js";

function clearSessionCookie(c: Context<AppEnv>) {
    const secure = c.req.url.startsWith("https:");
    deleteCookie(c, SESSION_COOKIE, {
        httpOnly: true,
        secure,
        sameSite: secure ? "None" : "Lax",
        path: "/",
    });
}

async function setSessionCookie(c: Context<AppEnv>, token: string, secret: string) {
    const secure = c.req.url.startsWith("https:");
    await setSignedCookie(c, SESSION_COOKIE, token, secret, {
        httpOnly: true,
        secure,
        sameSite: secure ? "None" : "Lax",
        path: "/",
        maxAge: SESSION_MAX_AGE,
    });
}

export async function signUp(c: Context<AppEnv>) {
    const input = signUpSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);

    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    const user = await withDb(c.env.DATABASE_URL, (db) => signUpUser(db, input.data, secret));
    if (!user) return c.json({ error: "Tên đăng nhập, số điện thoại hoặc email đã được sử dụng." }, 409);

    const accessToken = await createAccessToken(user.id, user.authVersion, secret);
    await setSessionCookie(c, accessToken, secret);
    return c.json({ user, accessToken, tokenType: "Bearer" }, 201);
}

export async function signIn(c: Context<AppEnv>) {
    const input = signInSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);

    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    const user = await withDb(c.env.DATABASE_URL, (db) => signInUser(db, input.data));
    if (!user) return c.json({ error: "Tên đăng nhập, số điện thoại hoặc mật khẩu không đúng." }, 401);

    const accessToken = await createAccessToken(user.id, user.authVersion, secret);
    await setSessionCookie(c, accessToken, secret);
    return c.json({ user, accessToken, tokenType: "Bearer" });
}

export async function sendSignupOtp(c: Context<AppEnv>) {
    const input = emailOtpSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);
    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    await withDb(c.env.DATABASE_URL, (db) =>
        sendEmailOtp(db, input.data.email, "signup", secret, c.env));
    return c.json({ message: "Nếu email có thể sử dụng, mã xác minh sẽ được gửi đến hộp thư." });
}

export async function forgotPassword(c: Context<AppEnv>) {
    const input = emailOtpSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);
    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    await withDb(c.env.DATABASE_URL, (db) =>
        sendEmailOtp(db, input.data.email, "password_reset", secret, c.env));
    return c.json({ message: "Nếu tài khoản tồn tại, mã đặt lại mật khẩu sẽ được gửi đến email." });
}

export async function resetPassword(c: Context<AppEnv>) {
    const input = resetPasswordSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);
    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    await withDb(c.env.DATABASE_URL, (db) => resetPasswordByEmailOtp(
        db, input.data.email, input.data.code, input.data.newPassword, secret,
    ));
    clearSessionCookie(c);
    return c.json({ message: "Mật khẩu đã được đặt lại. Vui lòng đăng nhập lại." });
}

export async function changePassword(c: Context<AppEnv>) {
    const input = changePasswordSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Mật khẩu mới phải khác mật khẩu cũ, có ít nhất 8 ký tự và tối đa 72 byte." }, 400);
    await withDb(c.env.DATABASE_URL, (db) => changeUserPassword(
        db, c.get("authUser").id, input.data.currentPassword, input.data.newPassword,
    ));
    clearSessionCookie(c);
    return c.json({ message: "Password changed. Please sign in again." });
}

export async function signOut(c: Context<AppEnv>) {
    clearSessionCookie(c);
    await withDb(c.env.DATABASE_URL, (db) => revokeUserSession(
        db, c.get("authUser").id, c.get("authUser").authVersion,
    ));
    return c.json({ message: "Signed out" });
}
