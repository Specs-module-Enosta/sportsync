import { Hono } from "hono";
import { requireAuth } from "../../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../../types.js";
import * as controller from "./chat.controller.js";

export const chatRoutes = new Hono<AppEnv>();
chatRoutes.use("*", requireAuth, requireTrustedOrigin);
chatRoutes.get("/:id/messages", controller.getMessages);
chatRoutes.post("/:id/messages", controller.postMessage);
chatRoutes.post("/:id/chat/read", controller.postRead);
chatRoutes.delete("/:id/messages/:messageId", controller.removeMessage);
