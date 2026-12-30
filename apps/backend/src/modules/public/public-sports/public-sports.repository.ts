import { and, asc, eq, inArray } from "drizzle-orm";
import type { Db } from "../../../db/client.js";
import { sports } from "../../../db/schema/index.js";

const PUBLIC_SPORT_CODES = ["FOOTBALL", "PICKLEBALL", "BADMINTON"] as const;

export interface PublicSportConfig {
  code: string;
  name: string;
  defaultDepositAmount: number;
  holdMinutes: number;
  cutoffMinutes: number;
  settlementTimeoutMinutes: number;
}

export async function findPublicSports(db: Db): Promise<PublicSportConfig[]> {
  const rows = await db.select({
    code: sports.code,
    name: sports.name,
    defaultDepositAmount: sports.defaultDepositAmount,
    holdMinutes: sports.holdMinutes,
    cutoffMinutes: sports.cutoffMinutes,
    settlementTimeoutMinutes: sports.settlementTimeoutMinutes,
  }).from(sports)
    .where(and(eq(sports.isActive, true), inArray(sports.code, PUBLIC_SPORT_CODES)))
    .orderBy(asc(sports.id));
  return rows.filter((row): row is PublicSportConfig =>
    row.defaultDepositAmount !== null && row.holdMinutes !== null &&
    row.cutoffMinutes !== null && row.settlementTimeoutMinutes !== null);
}
