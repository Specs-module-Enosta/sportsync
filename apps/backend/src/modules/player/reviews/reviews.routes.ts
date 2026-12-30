import { Hono } from "hono";
import { requireAuth } from "../../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../../types.js";
import { getMyReviews, getPublicReviews, postReview } from "./reviews.controller.js";

export const reviewsRoutes = new Hono<AppEnv>();

reviewsRoutes.get("/public", getPublicReviews);
reviewsRoutes.use("*", requireAuth);
reviewsRoutes.get("/me", getMyReviews);
reviewsRoutes.post("/", requireTrustedOrigin, postReview);
