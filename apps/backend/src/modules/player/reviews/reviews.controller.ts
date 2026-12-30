import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { createReviewSchema } from "./reviews.schema.js";
import * as repository from "./reviews.repository.js";

type C = Context<AppEnv>;

export async function getMyReviews(c: C) {
  const result = await withDb(c.env.DATABASE_URL, (db) => repository.getMyReviews(db, c.get("authUser").id));
  return c.json(result);
}

export async function postReview(c: C) {
  const input = createReviewSchema.safeParse(await c.req.json().catch(() => null));
  if (!input.success) throw new HTTPException(400, { message: "Invalid review data" });
  const review = await withDb(c.env.DATABASE_URL, (db) => repository.createReview(db, c.get("authUser").id, input.data));
  return c.json({ review }, 201);
}

export async function getPublicReviews(c: C) {
  const reviews = await withDb(c.env.DATABASE_URL, (db) => repository.listPublicReviews(db));
  return c.json({ reviews });
}
