import { withDb } from "../../client.js";
import { users, wallets } from "../../schema/index.js";
import { hashPassword } from "../../../modules/system/auth/auth.password.js";

const SEED_PASSWORD = "SportSync@123";

const PLAYER_SEED_BALANCE = "10000000";
// ADMIN accounts have no personal wallet, so the seed must not create one.
const accounts = [
  { email: "player@sportsync.dev", role: "PLAYER", displayName: "Người chơi mẫu", phone: "0900000001", walletBalance: PLAYER_SEED_BALANCE, createWallet: true },
  { email: "owner@sportsync.dev", role: "VENUE_OWNER", displayName: "Chủ sân mẫu", phone: "0900000002", walletBalance: "0", createWallet: true },
  { email: "admin@sportsync.dev", role: "ADMIN", displayName: "Quản trị viên", phone: "0900000003", walletBalance: "0", createWallet: false },
] as const;

async function seedAccounts(): Promise<void> {
  await withDb(process.env.DATABASE_URL, async (db) => {
    for (const account of accounts) {
      const passwordHash = await hashPassword(SEED_PASSWORD);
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

      if (account.createWallet && account.walletBalance !== "0") {
        await db
          .insert(wallets)
          .values({ userId: seeded.id, walletType: "PERSONAL", balance: account.walletBalance })
          .onConflictDoUpdate({
            target: wallets.userId,
            set: { balance: account.walletBalance, updatedAt: new Date() },
          });
      } else if (account.createWallet) {
        await db
          .insert(wallets)
          .values({ userId: seeded.id, walletType: "PERSONAL" })
          .onConflictDoNothing({ target: wallets.userId });
      }

      console.log(`seeded ${seeded.email} (${seeded.role}, ${seeded.status}) id=${seeded.id}`);
    }
  });
}

seedAccounts().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
