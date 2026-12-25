import { hash } from "bcryptjs";
import { withDb } from "../client.js";
import { users } from "../schema/index.js";

const SEED_PASSWORD = "SportSync@123";
const BCRYPT_COST = 12;

const accounts = [
  { email: "player@sportsync.dev", role: "PLAYER" },
  { email: "owner@sportsync.dev", role: "VENUE_OWNER" },
  { email: "admin@sportsync.dev", role: "ADMIN" },
] as const;

async function seedAccounts(): Promise<void> {
  await withDb(process.env.DATABASE_URL, async (db) => {
    for (const account of accounts) {
      const passwordHash = await hash(SEED_PASSWORD, BCRYPT_COST);
      const [seeded] = await db
        .insert(users)
        .values({
          email: account.email,
          passwordHash,
          role: account.role,
          status: "Active",
        })
        .onConflictDoUpdate({
          target: users.email,
          set: {
            passwordHash,
            role: account.role,
            status: "Active",
          },
        })
        .returning({ id: users.id, email: users.email, role: users.role, status: users.status });

      console.log(`seeded ${seeded.email} (${seeded.role}, ${seeded.status}) id=${seeded.id}`);
    }
  });
}

seedAccounts().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
