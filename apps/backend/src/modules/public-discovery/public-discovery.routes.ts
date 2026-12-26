import { Hono } from "hono";
import { withDb } from "../../db/client.js";
import type { AppEnv } from "../../types.js";
import { publicSosQuerySchema, publicTeamIdSchema, publicTeamQuerySchema } from "./public-discovery.schema.js";
import { getPublicTeam, listPublicSos, listPublicTeams } from "./public-discovery.service.js";

function readQuery(params: URLSearchParams, allowed: string[]): Record<string, string> | null {
  if ([...params.keys()].some((key) => !allowed.includes(key) || params.getAll(key).length !== 1)) {
    return null;
  }
  return Object.fromEntries(params);
}

export const publicTeamRoutes = new Hono<AppEnv>();

publicTeamRoutes.get("/", async (c) => {
  const query = readQuery(new URL(c.req.url).searchParams, ["search", "sport"]);
  if (!query) return c.json({ error: "Invalid query" }, 400);
  const parsed = publicTeamQuerySchema.safeParse(query);
  if (!parsed.success) return c.json({ error: "Invalid query" }, 400);
  return c.json(await withDb(c.env.DATABASE_URL, (db) => listPublicTeams(db, parsed.data)));
});

publicTeamRoutes.get("/:id", async (c) => {
  const id = publicTeamIdSchema.safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "Invalid id" }, 400);
  if ([...new URL(c.req.url).searchParams.keys()].length > 0) {
    return c.json({ error: "Invalid query" }, 400);
  }
  return c.json(await withDb(c.env.DATABASE_URL, (db) => getPublicTeam(db, id.data)));
});

export const publicSosRoutes = new Hono<AppEnv>();

publicSosRoutes.get("/", async (c) => {
  const query = readQuery(new URL(c.req.url).searchParams, ["sport", "radius"]);
  if (!query) return c.json({ error: "Invalid query" }, 400);
  const parsed = publicSosQuerySchema.safeParse(query);
  if (!parsed.success) return c.json({ error: "Invalid query" }, 400);
  return c.json(await withDb(c.env.DATABASE_URL, (db) => listPublicSos(db, parsed.data)));
});
