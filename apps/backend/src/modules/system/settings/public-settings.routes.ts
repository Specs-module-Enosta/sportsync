import { Hono } from "hono";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { getAppliedSettings, publicSettings } from "./settings.service.js";

export const publicSettingsRoutes = new Hono<AppEnv>();

publicSettingsRoutes.get("/", async (c) => {
  const settings = await withDb(c.env.DATABASE_URL, (db) => getAppliedSettings(db));
  return c.json({ settings: publicSettings(settings) });
});
