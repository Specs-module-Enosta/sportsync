import type { Context } from "hono";
import { deleteCookie, setSignedCookie } from "hono/cookie";
import { withDb } from "../../db/client.js";
import type { AppEnv } from "../../types.js";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "./auth.constants.js";
import { signInSchema, signUpSchema } from "./auth.schema.js";
import { createSessionValue, requireAuthSecret, signInUser, signUpUser } from "./auth.service.js";

async function setSessionCookie(c: Context<AppEnv>, userId: string, secret: string) {
    const secure = c.req.url.startsWith("https:");
    await setSignedCookie(c, SESSION_COOKIE, createSessionValue(userId), secret, {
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
    if (!user) return c.json({ error: "Email already exists" }, 409);

    await setSessionCookie(c, user.id, secret);
    return c.json({ user }, 201);
}

export async function signIn(c: Context<AppEnv>) {
    const input = signInSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: "Validation failed" }, 400);

    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    const user = await withDb(c.env.DATABASE_URL, (db) => signInUser(db, input.data));
    if (!user) return c.json({ error: "Invalid email or password" }, 401);

    await setSessionCookie(c, user.id, secret);
    return c.json({ user });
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
