import { withDb } from "../../client.js";
import { platformSettings } from "../../schema/index.js";

async function seedPlatformSettings(): Promise<void> {
  await withDb(process.env.DATABASE_URL, async (db) => {
    const [seeded] = await db
      .insert(platformSettings)
      .values({
        id: true,
        systemName: "SportSync",
        supportEmail: "support@sportsync.dev",
        supportPhone: "0900000000",
      })
      .onConflictDoNothing({ target: platformSettings.id })
      .returning({ id: platformSettings.id, systemName: platformSettings.systemName });
    console.log(seeded ? `seeded platform_settings (${seeded.systemName})` : "platform_settings already exists");
  });
}

seedPlatformSettings().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
