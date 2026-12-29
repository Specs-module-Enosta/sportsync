import { withDb } from "../../client.js";
import { sports } from "../../schema/index.js";

const configuredSports = [
  { code: "FOOTBALL", name: "Bóng đá", defaultDepositAmount: 20_000, holdMinutes: 10, cutoffMinutes: 120, settlementTimeoutMinutes: 15 },
  { code: "PICKLEBALL", name: "Pickleball", defaultDepositAmount: 20_000, holdMinutes: 10, cutoffMinutes: 120, settlementTimeoutMinutes: 15 },
  { code: "BADMINTON", name: "Cầu lông", defaultDepositAmount: 10_000, holdMinutes: 10, cutoffMinutes: 120, settlementTimeoutMinutes: 15 },
] as const;

async function seedSports(): Promise<void> {
  await withDb(process.env.DATABASE_URL, async (db) => {
    for (const sport of configuredSports) {
      const [seeded] = await db
        .insert(sports)
        .values(sport)
        .onConflictDoUpdate({
          target: sports.code,
          set: {
            name: sport.name,
            isActive: true,
            defaultDepositAmount: sport.defaultDepositAmount,
            holdMinutes: sport.holdMinutes,
            cutoffMinutes: sport.cutoffMinutes,
            settlementTimeoutMinutes: sport.settlementTimeoutMinutes,
          },
        })
        .returning({ id: sports.id, code: sports.code });
      console.log(`seeded ${seeded.code} id=${seeded.id}`);
    }
  });
}

seedSports().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
