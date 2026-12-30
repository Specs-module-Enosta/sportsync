import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import {
  adminResolveSchema,
  adminStatementQuerySchema,
  partnerConfirmSchema,
  partnerDisputeSchema,
  revenueOverviewQuerySchema,
} from "./revenue.schema.js";
import * as service from "./revenue.service.js";

type C = Context<AppEnv>;

function user(c: C) {
  return c.get("authUser");
}

async function body(c: C): Promise<unknown> {
  const text = await c.req.text().catch(() => "");
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function statementId(c: C) {
  const parsed = z.uuid().safeParse(c.req.param("id"));
  if (!parsed.success) throw new HTTPException(400, { message: "Invalid statement id" });
  return parsed.data;
}

export async function getRevenueOverview(c: C) {
  const input = revenueOverviewQuerySchema.safeParse(
    Object.fromEntries(new URL(c.req.url).searchParams),
  );
  if (!input.success) throw new HTTPException(400, { message: "Invalid query" });
  const result = await withDb(c.env.DATABASE_URL, (db) =>
    service.getRevenueOverview(db, user(c), input.data));
  return c.json(result);
}

export async function postConfirmStatement(c: C) {
  const input = partnerConfirmSchema.safeParse(await body(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const id = statementId(c);
  const result = await withDb(c.env.DATABASE_URL, (db) =>
    service.confirmRevenueStatement(db, user(c), id, input.data.note));
  return c.json(result);
}

export async function postDisputeStatement(c: C) {
  const input = partnerDisputeSchema.safeParse(await body(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const id = statementId(c);
  const result = await withDb(c.env.DATABASE_URL, (db) =>
    service.disputeRevenueStatement(db, user(c), id, input.data.reason));
  return c.json(result);
}

export async function getAdminStatements(c: C) {
  const input = adminStatementQuerySchema.safeParse(
    Object.fromEntries(new URL(c.req.url).searchParams),
  );
  if (!input.success) throw new HTTPException(400, { message: "Invalid query" });
  const result = await withDb(c.env.DATABASE_URL, (db) =>
    service.listAdminRevenueStatements(db, user(c), input.data.status));
  return c.json(result);
}

export async function postResolveStatement(c: C) {
  const input = adminResolveSchema.safeParse(await body(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const id = statementId(c);
  const result = await withDb(c.env.DATABASE_URL, (db) =>
    service.resolveRevenueStatement(db, user(c), id, input.data.action, input.data.note));
  return c.json(result);
}
