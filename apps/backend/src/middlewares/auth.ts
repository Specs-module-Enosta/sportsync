import type { Context } from "hono";
import { getSignedCookie } from "hono/cookie";
import { withDb } from "../db/client.js";
import { SESSION_COOKIE } from "../modules/auth/auth.constants.js";
import { getActiveAuthUser, parseSessionValue, requireAuthSecret } from "../modules/auth/auth.service.js";
import type { AppEnv } from "../types.js";

export async function requireAuth(c: Context<AppEnv>, next: () => Promise<void>) {
  let secret: string;
  try {
    secret = requireAuthSecret(c.env.AUTH_SECRET);
  } catch {
    return c.json({ error: "Authentication is not configured" }, 503);
  }

  const signedSession = await getSignedCookie(c, secret, SESSION_COOKIE);
  if (!signedSession) return c.json({ error: "Authentication required" }, 401);

  const session = parseSessionValue(signedSession);
  if (!session) return c.json({ error: "Authentication required" }, 401);

  if (!c.env.DATABASE_URL) {
    return c.json({ error: "Database not configured" }, 503);
  }

  const user = await withDb(c.env.DATABASE_URL, (db) => getActiveAuthUser(db, session.userId));
  if (!user || session.authVersion !== user.authVersion) {
    return c.json({ error: "Authentication required" }, 401);
  }

  c.set("authUser", {
    id: user.id,
    role: user.role,
    email: user.email,
    authVersion: user.authVersion,
  });
  await next();
}
