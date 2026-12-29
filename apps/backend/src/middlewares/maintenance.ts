import type { MiddlewareHandler } from "hono";
import { withDb } from "../db/client.js";
import type { AppEnv } from "../types.js";
import { getAppliedSettings, maintenanceWindow } from "../modules/system/settings/settings.service.js";

const EXEMPT_PREFIXES = ["/health", "/public/settings", "/admin", "/users/signIn", "/users/signOut", "/users/me", "/payments/payos/webhook"];

export const maintenanceMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.req.method === "OPTIONS" || c.req.method === "HEAD") return next();
  const path = new URL(c.req.url).pathname;
  if (EXEMPT_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return next();
  if (!c.env.DATABASE_URL) return next();
  try {
    const settings = await withDb(c.env.DATABASE_URL, (db) => getAppliedSettings(db));
    const maintenance = maintenanceWindow(settings);
    if (maintenance.active) {
      return c.json({
        error: "MAINTENANCE",
        message: maintenance.message,
        startAt: settings.maintenanceStartAt?.toISOString() ?? null,
        endAt: settings.maintenanceEndAt?.toISOString() ?? null,
      }, 503);
    }
  } catch {
    // Do not block traffic when the settings lookup itself is unavailable.
  }
  await next();
};
