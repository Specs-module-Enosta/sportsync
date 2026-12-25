import { eq, sql } from "drizzle-orm";
import { withDb } from "../client.js";
import { sports } from "../schema/index.js";

const configuredSports = [
  { code: "FOOTBALL", name: "Bóng đá", aliases: ["football", "bóng đá"], defaultDepositAmount: 20_000, holdMinutes: 10, cutoffMinutes: 120, settlementTimeoutMinutes: 15 },
  { code: "PICKLEBALL", name: "Pickleball", aliases: ["pickleball"], defaultDepositAmount: 20_000, holdMinutes: 10, cutoffMinutes: 60, settlementTimeoutMinutes: 15 },
  { code: "BADMINTON", name: "Cầu lông", aliases: ["badminton", "cầu lông"], defaultDepositAmount: 10_000, holdMinutes: 10, cutoffMinutes: 60, settlementTimeoutMinutes: 15 },
] as const;

async function seedSports(): Promise<void> {
  await withDb(process.env.DATABASE_URL, async (db) => {
    const results = await db.transaction(async (tx) => {
      // Serialize inspection and mutation so a concurrent seed cannot invalidate the check.
      await tx.execute(sql`LOCK TABLE sports IN SHARE ROW EXCLUSIVE MODE`);
      const existing = await tx.select().from(sports);
      const mismatches: string[] = [];

      for (const expected of configuredSports) {
        const byCode = existing.find((row) => row.code === expected.code);
        const byName = existing.find((row) => expected.aliases.some((alias) => alias === row.name.toLowerCase()));
        if (byCode && !expected.aliases.some((alias) => alias === byCode.name.toLowerCase())) {
          mismatches.push(`code ${expected.code} belongs to unexpected sport "${byCode.name}" (id=${byCode.id})`);
        }
        if (byName && byName.code !== expected.code) {
          mismatches.push(`name "${byName.name}" belongs to code ${byName.code}, expected ${expected.code} (id=${byName.id})`);
        }
        const caseVariant = existing.find(
          (row) => row.code.toUpperCase() === expected.code && row.code !== expected.code,
        );
        if (caseVariant) {
          mismatches.push(`code ${expected.code} has case variant ${caseVariant.code} (id=${caseVariant.id})`);
        }
      }
      if (mismatches.length > 0) {
        throw new Error(`Sports seed aborted before mutation:\n${mismatches.join("\n")}`);
      }

      const results: string[] = [];
      for (const expected of configuredSports) {
        const current = existing.find((row) => row.code === expected.code);
        const config = {
          defaultDepositAmount: expected.defaultDepositAmount,
          holdMinutes: expected.holdMinutes,
          cutoffMinutes: expected.cutoffMinutes,
          settlementTimeoutMinutes: expected.settlementTimeoutMinutes,
        };
        if (current) {
          await tx.update(sports).set({
            defaultDepositAmount: current.defaultDepositAmount ?? config.defaultDepositAmount,
            holdMinutes: current.holdMinutes ?? config.holdMinutes,
            cutoffMinutes: current.cutoffMinutes ?? config.cutoffMinutes,
            settlementTimeoutMinutes: current.settlementTimeoutMinutes ?? config.settlementTimeoutMinutes,
          }).where(eq(sports.id, current.id));
          results.push(`verified ${expected.code} id=${current.id}, existing admin configuration preserved`);
        } else {
          const [created] = await tx.insert(sports).values({
            code: expected.code,
            name: expected.name,
            ...config,
          }).returning({ id: sports.id });
          results.push(`created ${expected.code} id=${created.id}`);
        }
      }
      return results;
    });
    for (const result of results) console.log(result);
  });
}

seedSports().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
