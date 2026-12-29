import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import * as service from "./player.service.js";
import {
  playerBookingQuerySchema, playerCheckinSchema, playerMatchIdSchema, playerSkillLevelSchema,
  playerSosCreateSchema, playerSportCodeSchema, playerTeamsQuerySchema,
} from "./player.schema.js";

type C = Context<AppEnv>;

function actor(c: C) {
  return c.get("authUser");
}

function roomId(c: C) {
  const parsed = playerMatchIdSchema.safeParse(c.req.param("id"));
  if (!parsed.success) throw new HTTPException(400, { message: "Invalid id" });
  return parsed.data;
}

async function json<T>(c: C, schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } }) {
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) throw new HTTPException(400, { message: "Validation failed" });
  return parsed.data;
}

export async function getOverview(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.getOverview(db, actor(c))));
}

export async function getTeams(c: C) {
  const query = playerTeamsQuerySchema.safeParse(c.req.query());
  if (!query.success) throw new HTTPException(400, { message: "Validation failed" });
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.getTeams(db, actor(c), query.data.scope)));
}

export async function getHistory(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.getHistory(db, actor(c))));
}

export async function getTeam(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.getTeam(db, actor(c), roomId(c))));
}

export async function getSkills(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.getSkills(db, actor(c))));
}

export async function putSkill(c: C) {
  const code = playerSportCodeSchema.safeParse(c.req.param("code"));
  if (!code.success) throw new HTTPException(400, { message: "Invalid sport code" });
  const input = await json(c, playerSkillLevelSchema);
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.updateSkill(db, actor(c), code.data, input.level)));
}

export async function getCheckinToken(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.createCheckinToken(c.env, db, actor(c), roomId(c))));
}

export async function postCheckin(c: C) {
  const input = await json(c, playerCheckinSchema);
  return c.json(await withDb(c.env.DATABASE_URL, (db) =>
    service.checkIn(c.env, db, actor(c), roomId(c), input.token)));
}

export async function postJoinWaitlist(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.joinWaitlist(db, actor(c), roomId(c))), 201);
}

export async function postLeaveWaitlist(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.leaveWaitlist(db, actor(c), roomId(c))));
}

export async function postRemoveWaitlisted(c: C) {
  const participantId = playerMatchIdSchema.safeParse(c.req.param("participantId"));
  if (!participantId.success) throw new HTTPException(400, { message: "Invalid id" });
  return c.json(await withDb(c.env.DATABASE_URL, (db) =>
    service.removeWaitlisted(db, actor(c), roomId(c), participantId.data)));
}

export async function getBookings(c: C) {
  const query = playerBookingQuerySchema.parse(c.req.query());
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.getBookings(db, actor(c), query.bookingId)));
}

export async function getSos(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.getSos(db, actor(c))));
}

export async function postSos(c: C) {
  const input = await json(c, playerSosCreateSchema);
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.createSos(db, actor(c), input)), 201);
}

export async function postCloseSos(c: C) {
  const sosId = playerMatchIdSchema.safeParse(c.req.param("id"));
  if (!sosId.success) throw new HTTPException(400, { message: "Invalid id" });
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.closeSos(db, actor(c), sosId.data)));
}
