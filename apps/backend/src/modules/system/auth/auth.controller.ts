import type { Context } from "hono";
import { deleteCookie, setSignedCookie } from "hono/cookie";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "./auth.constants.js";
import { changePasswordSchema, signInSchema, signUpSchema } from "./auth.schema.js";
import { changeUserPassword, createSessionValue, requireAuthSecret, signInUser, signUpUser } from "./auth.service.js";

async function setSessionCookie(c: Context<AppEnv>, userId: string, secret: string, authVersion: number) {
    const secure = c.req.url.startsWith("https:");
    await setSignedCookie(c, SESSION_COOKIE, createSessionValue(userId, authVersion), secret, {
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
    const user = await withDb(c.env.DATABASE_URL, (db) => signUpUser(db, input.data));
    if (!user) return c.json({ error: "Tên đăng nhập, số điện thoại hoặc email đã được sử dụng." }, 409);

    await setSessionCookie(c, user.id, secret, user.authVersion);
    return c.json({ user }, 201);
}

export async function signIn(c: Context<AppEnv>) {
    const input = signInSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);

    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    const user = await withDb(c.env.DATABASE_URL, (db) => signInUser(db, input.data));
    if (!user) return c.json({ error: "Tên đăng nhập, số điện thoại hoặc mật khẩu không đúng." }, 401);

    await setSessionCookie(c, user.id, secret, user.authVersion);
    return c.json({ user });
}

export async function changePassword(c: Context<AppEnv>) {
    const input = changePasswordSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Mật khẩu mới phải khác mật khẩu cũ, có ít nhất 8 ký tự và tối đa 72 byte." }, 400);
    await withDb(c.env.DATABASE_URL, (db) => changeUserPassword(
        db, c.get("authUser").id, input.data.currentPassword, input.data.newPassword,
    ));
    return signOut(c);
}

export async function signOut(c: Context<AppEnv>) {
    const secure = c.req.url.startsWith("https:");
    deleteCookie(c, SESSION_COOKIE, {
        httpOnly: true,
        secure,
        sameSite: secure ? "None" : "Lax",
        path: "/",
    });

    return c.json({ message: "Signed out" });
}
