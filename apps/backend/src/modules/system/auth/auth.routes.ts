import { Hono } from "hono";
import type { AppEnv } from "../../../types.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import {
    changePassword,
    forgotPassword,
    resetPassword,
    sendSignupOtp,
    signIn,
    signOut,
    signUp,
} from "./auth.controller.js";
import { requireAuth } from "../../../middlewares/auth.js";

export const authRoutes = new Hono<AppEnv>();

authRoutes.post("/signUp", requireTrustedOrigin, signUp);
authRoutes.post("/sendSignUpOtp", requireTrustedOrigin, sendSignupOtp);
authRoutes.post("/signIn", requireTrustedOrigin, signIn);
authRoutes.post("/forgotPassword", requireTrustedOrigin, forgotPassword);
authRoutes.post("/resetPassword", requireTrustedOrigin, resetPassword);
authRoutes.post("/signOut", requireTrustedOrigin, requireAuth, signOut);
authRoutes.post("/changePassword", requireTrustedOrigin, requireAuth, changePassword);
