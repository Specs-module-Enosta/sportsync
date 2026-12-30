import { Hono } from "hono";
import { requireAuth } from "../../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../../types.js";
import { createTopup, getTopup, getWallet, issueTopupLink } from "./wallets.controller.js";

export const walletRoutes = new Hono<AppEnv>();
walletRoutes.use("*", requireAuth, requireTrustedOrigin);
walletRoutes.get("/me", getWallet);
walletRoutes.post("/topups", createTopup);
walletRoutes.get("/topups/:id", getTopup);
walletRoutes.post("/topups/:id/link", issueTopupLink);
