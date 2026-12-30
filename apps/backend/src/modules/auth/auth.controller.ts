import type { Context } from "hono";
import { deleteCookie, setSignedCookie } from "hono/cookie";
import { withDb } from "../../db/client.js";
import type { AppEnv } from "../../types.js";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "./auth.constants.js";
import { emailOtpSchema, resetPasswordSchema, signInSchema, signUpSchema } from "./auth.schema.js";
import {
    createSessionValue,
    requireAuthSecret,
    resetPasswordByOtp,
    sendPasswordResetOtp,
    signInUser,
    signUpUser,
} from "./auth.service.js";

async function setSessionCookie(c: Context<AppEnv>, userId: string, authVersion: number, secret: string) {
    const secure = c.req.url.startsWith("https:");
    await setSignedCookie(c, SESSION_COOKIE, createSessionValue(userId, authVersion), secret, {
        httpOnly: true,
        secure,
        sameSite: secure ? "None" : "Lax",
        path: "/",
        maxAge: SESSION_MAX_AGE,
    });
}

function clearSessionCookie(c: Context<AppEnv>) {
    const secure = c.req.url.startsWith("https:");
    deleteCookie(c, SESSION_COOKIE, {
        httpOnly: true,
        secure,
        sameSite: secure ? "None" : "Lax",
        path: "/",
    });
}

export async function signUp(c: Context<AppEnv>) {
    const input = signUpSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);

    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    const result = await withDb(c.env.DATABASE_URL, (db) => signUpUser(db, input.data));
    if (!result) return c.json({ error: "Email already exists" }, 409);

    await setSessionCookie(c, result.user.id, result.authVersion, secret);
    return c.json({ user: result.user }, 201);
}

export async function signIn(c: Context<AppEnv>) {
    const input = signInSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);

    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    const result = await withDb(c.env.DATABASE_URL, (db) => signInUser(db, input.data));
    if (!result) return c.json({ error: "Invalid email or password" }, 401);

    await setSessionCookie(c, result.user.id, result.authVersion, secret);
    return c.json({ user: result.user });
}

export async function signOut(c: Context<AppEnv>) {
    clearSessionCookie(c);
    return c.json({ message: "Signed out" });
}

export async function forgotPassword(c: Context<AppEnv>) {
    const input = emailOtpSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);

    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    await withDb(c.env.DATABASE_URL, (db) =>
        sendPasswordResetOtp(db, input.data.email, secret, c.env));
    return c.json({ message: "Nếu tài khoản tồn tại, mã đặt lại mật khẩu sẽ được gửi đến email." });
}

export async function resetPassword(c: Context<AppEnv>) {
    const input = resetPasswordSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);

    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    await withDb(c.env.DATABASE_URL, (db) => resetPasswordByOtp(db, input.data, secret));
    clearSessionCookie(c);
    return c.json({ message: "Mật khẩu đã được đặt lại. Vui lòng đăng nhập lại." });
}
