import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types.js";

export const corsMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const origin = c.req.header("Origin");
  const allowed = Boolean(origin) && origin === c.env.CORS_ALLOWED_ORIGIN;

  if (c.req.method === "OPTIONS") {
    c.res = allowed
      ? new Response(null, { status: 204 })
      : Response.json({ error: "Origin not allowed" }, { status: 403 });
  } else {
    await next();
  }

  c.res.headers.append("Vary", "Origin");
  if (allowed && origin) {
    c.res.headers.set("Access-Control-Allow-Origin", origin);
    c.res.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    c.res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    c.res.headers.set("Access-Control-Max-Age", "86400");
    c.res.headers.set("Access-Control-Allow-Credentials", "true");
  }
};
