import { Hono } from "hono";
import { requireAuth } from "../../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../../types.js";
import { getOwnProfile, getUser, updateOwnProfile } from "./users.controller.js";

export const usersRoutes = new Hono<AppEnv>();

usersRoutes.get("/me", requireAuth, (c) => c.json({ user: c.get("authUser") }));
usersRoutes.get("/me/profile", requireAuth, getOwnProfile);
usersRoutes.patch("/me/profile", requireAuth, requireTrustedOrigin, updateOwnProfile);
usersRoutes.get("/:id", requireAuth, getUser);
