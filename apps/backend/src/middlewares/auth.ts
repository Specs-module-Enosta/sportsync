import type { Context } from "hono";
import { getSignedCookie } from "hono/cookie";
import { withDb } from "../db/client.js";
import { SESSION_COOKIE } from "../modules/system/auth/auth.constants.js";
import { getActiveAuthUser, parseAccessToken, parseSessionValue, requireAuthSecret } from "../modules/system/auth/auth.service.js";
import type { AppEnv } from "../types.js";

/** Sets authUser when a valid session cookie exists; never blocks the request. */
export async function optionalAuth(c: Context<AppEnv>, next: () => Promise<void>) {
  try {
    const secret = requireAuthSecret(c.env.AUTH_SECRET);
    const bearer = c.req.header("Authorization");
    const signedSession = bearer ? null : await getSignedCookie(c, secret, SESSION_COOKIE);
    const session = bearer?.startsWith("Bearer ")
      ? await parseAccessToken(bearer.slice(7), secret)
      : signedSession
        ? await parseAccessToken(signedSession, secret) ?? parseSessionValue(signedSession)
        : null;
    if (session && c.env.DATABASE_URL) {
      const user = await withDb(c.env.DATABASE_URL, (db) => getActiveAuthUser(db, session.userId));
      if (user && (session.authVersion ?? 0) === user.authVersion) {
        c.set("authUser", { id: user.id, role: user.role, authVersion: user.authVersion, email: user.email, username: user.username, phone: user.phone });
      }
    }
  } catch {
    // Public endpoints stay reachable without an authenticated session.
  }
  await next();
}

export async function requireAuth(c: Context<AppEnv>, next: () => Promise<void>) {
  let secret: string;
  try {
    secret = requireAuthSecret(c.env.AUTH_SECRET);
  } catch {
    return c.json({ error: "Authentication is not configured" }, 503);
  }

  const bearer = c.req.header("Authorization");
  const signedSession = bearer ? null : await getSignedCookie(c, secret, SESSION_COOKIE);
  if (!bearer && !signedSession) return c.json({ error: "Authentication required" }, 401);

  const session = bearer?.startsWith("Bearer ")
    ? await parseAccessToken(bearer.slice(7), secret)
    : signedSession
      ? await parseAccessToken(signedSession, secret) ?? parseSessionValue(signedSession)
      : null;
  if (!session) return c.json({ error: "Authentication required" }, 401);

  if (!c.env.DATABASE_URL) {
    return c.json({ error: "Database not configured" }, 503);
  }

  const user = await withDb(c.env.DATABASE_URL, (db) => getActiveAuthUser(db, session.userId));
  if (!user || (session.authVersion ?? 0) !== user.authVersion) return c.json({ error: "Authentication required" }, 401);

  c.set("authUser", { id: user.id, role: user.role, authVersion: user.authVersion, email: user.email, username: user.username, phone: user.phone });
  await next();
}
