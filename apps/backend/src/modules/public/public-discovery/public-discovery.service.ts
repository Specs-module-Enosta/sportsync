import { HTTPException } from "hono/http-exception";
import type { Db } from "../../../db/client.js";
import { findPublicSos, findPublicTeam, findPublicTeams } from "./public-discovery.repository.js";
import type { PublicSosQuery, PublicTeamQuery } from "./public-discovery.schema.js";

export async function listPublicTeams(db: Db, input: PublicTeamQuery, now = new Date(),
  viewerId?: string) {
  return { teams: await findPublicTeams(db, input, now, viewerId) };
}

export async function getPublicTeam(db: Db, id: string, now = new Date()) {
  const team = await findPublicTeam(db, id, now);
  if (!team) throw new HTTPException(404, { message: "Team not found" });
  return { team };
}

export async function listPublicSos(db: Db, input: PublicSosQuery, now = new Date()) {
  return { requests: await findPublicSos(db, input, now) };
}
