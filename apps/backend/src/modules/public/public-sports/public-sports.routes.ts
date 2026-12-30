import { Hono } from "hono";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { findPublicSports } from "./public-sports.repository.js";

export const publicSportsRoutes = new Hono<AppEnv>();

publicSportsRoutes.get("/", async (c) => {
  const sports = await withDb(c.env.DATABASE_URL, (db) => findPublicSports(db));
  return c.json({ sports });
});
