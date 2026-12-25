import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types.js";

export const requireTrustedOrigin: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(c.req.method)) return next();
  const origin = c.req.header("Origin");
  const sameOrigin = new URL(c.req.url).origin;
  if (!origin || (origin !== sameOrigin && origin !== c.env.CORS_ALLOWED_ORIGIN)) {
    return c.json({ error: "Origin not allowed" }, 403);
  }
  await next();
};
