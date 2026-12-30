import { Hono } from "hono";
import type { AppEnv } from "../../types.js";
import { requireTrustedOrigin } from "../../middlewares/trusted-origin.js";
import { forgotPassword, resetPassword, signIn, signOut, signUp } from "./auth.controller.js";

export const authRoutes = new Hono<AppEnv>();

authRoutes.post("/signUp", requireTrustedOrigin, signUp);
authRoutes.post("/signIn", requireTrustedOrigin, signIn);
authRoutes.post("/signOut", requireTrustedOrigin, signOut);
authRoutes.post("/forgotPassword", requireTrustedOrigin, forgotPassword);
authRoutes.post("/resetPassword", requireTrustedOrigin, resetPassword);
