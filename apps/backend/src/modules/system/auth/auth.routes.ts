import { Hono } from "hono";
import type { AppEnv } from "../../../types.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import { changePassword, signIn, signOut, signUp } from "./auth.controller.js";
import { requireAuth } from "../../../middlewares/auth.js";

export const authRoutes = new Hono<AppEnv>();

authRoutes.post("/signUp", requireTrustedOrigin, signUp);
authRoutes.post("/signIn", requireTrustedOrigin, signIn);
authRoutes.post("/signOut", requireTrustedOrigin, signOut);
authRoutes.post("/changePassword", requireTrustedOrigin, requireAuth, changePassword);
