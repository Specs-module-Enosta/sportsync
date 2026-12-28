import { hash } from "bcryptjs";
import { withDb } from "../client.js";
import { users, wallets } from "../schema/index.js";

const SEED_PASSWORD = "SportSync@123";
const BCRYPT_COST = 12;

const accounts = [
  { email: "player@sportsync.dev", role: "PLAYER", displayName: "Người chơi mẫu", phone: "0900000001" },
  { email: "owner@sportsync.dev", role: "VENUE_OWNER", displayName: "Chủ sân mẫu", phone: "0900000002" },
  { email: "admin@sportsync.dev", role: "ADMIN", displayName: "Quản trị viên", phone: "0900000003" },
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
          displayName: account.displayName,
          phone: account.phone,
        })
        .onConflictDoUpdate({
          target: users.email,
          set: {
            passwordHash,
            role: account.role,
            status: "Active",
            displayName: account.displayName,
            phone: account.phone,
          },
        })
        .returning({ id: users.id, email: users.email, role: users.role, status: users.status });

      await db
        .insert(wallets)
        .values({ userId: seeded.id, walletType: "PERSONAL" })
        .onConflictDoNothing({ target: wallets.userId });

      console.log(`seeded ${seeded.email} (${seeded.role}, ${seeded.status}) id=${seeded.id}`);
    }
  });
}

seedAccounts().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
