import { Hono } from "hono";
import { requireAuth } from "../../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../../types.js";
import { list, markAllRead, markOneRead, registerToken, unreadCount, unregisterToken } from "./notifications.controller.js";

export const notificationsRoutes = new Hono<AppEnv>();
notificationsRoutes.use("*", requireAuth);
notificationsRoutes.get("/", list);
notificationsRoutes.get("/unread-count", unreadCount);
notificationsRoutes.post("/tokens", requireTrustedOrigin, registerToken);
notificationsRoutes.post("/tokens/unregister", requireTrustedOrigin, unregisterToken);
notificationsRoutes.post("/read-all", requireTrustedOrigin, markAllRead);
notificationsRoutes.patch("/:id/read", requireTrustedOrigin, markOneRead);
