import { and, eq } from "drizzle-orm";
import { withDb } from "../../client.js";
import { courtSlots, courts, sports, users, venues } from "../../schema/index.js";

const OWNER_EMAIL = "owner@sportsync.dev";
const REVIEWER_EMAIL = "admin@sportsync.dev";
const SLOT_HOURS = [17, 18, 19, 20];
const SLOT_DAYS = 7;
const SLOT_DURATION_MINUTES = 60;

const fixtures = [
  {
    name: "Sân bóng đá Tuyên Sơn",
    address: "Khu thể thao Tuyên Sơn, đường 2/9",
    areaName: "Hải Châu",
    city: "Đà Nẵng",
    latitude: 16.03375,
    longitude: 108.21372,
    sportCode: "FOOTBALL",
    courts: [
      { name: "Sân 5 người A", surfaceType: "Cỏ nhân tạo", price: 200_000 },
      { name: "Sân 5 người B", surfaceType: "Cỏ nhân tạo", price: 200_000 },
    ],
  },
  {
    name: "Nhà thi đấu cầu lông Sơn Trà",
    address: "30 Trần Thánh Tông, phường An Hải Bắc",
    areaName: "Sơn Trà",
    city: "Đà Nẵng",
    latitude: 16.07912,
    longitude: 108.24315,
    sportCode: "BADMINTON",
    courts: [
      { name: "Sân 1", surfaceType: "Thảm PVC", price: 80_000 },
      { name: "Sân 2", surfaceType: "Thảm PVC", price: 80_000 },
    ],
  },
  {
    name: "Sân Pickleball Mỹ Khê",
    address: "Đường Võ Nguyên Giáp, phường Phước Mỹ",
    areaName: "Ngũ Hành Sơn",
    city: "Đà Nẵng",
    latitude: 16.05582,
    longitude: 108.24621,
    sportCode: "PICKLEBALL",
    courts: [{ name: "Sân 1", surfaceType: "Sân ngoài trời", price: 150_000 }],
  },
] as const;

function vietnamDate(offsetDays: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" })
    .format(new Date(Date.now() + offsetDays * 86_400_000));
}

async function seedVenues(): Promise<void> {
  await withDb(process.env.DATABASE_URL, async (db) => {
    const [owner] = await db.select({ id: users.id }).from(users).where(eq(users.email, OWNER_EMAIL));
    if (!owner) throw new Error(`Seed owner ${OWNER_EMAIL} not found. Run db:seed:accounts first.`);
    const [reviewer] = await db.select({ id: users.id }).from(users).where(eq(users.email, REVIEWER_EMAIL));

    const now = new Date();
    let insertedSlots = 0;
    for (const fixture of fixtures) {
      const [sport] = await db.select({ id: sports.id }).from(sports)
        .where(eq(sports.code, fixture.sportCode));
      if (!sport) throw new Error(`Seed sport ${fixture.sportCode} not found. Run db:seed:sports first.`);

      const venueValues = {
        ownerUserId: owner.id,
        name: fixture.name,
        address: fixture.address,
        areaName: fixture.areaName,
        city: fixture.city,
        latitude: fixture.latitude,
        longitude: fixture.longitude,
        status: "ACTIVE",
        suspendedAt: null,
        suspendedByUserId: null,
        suspensionReason: null,
        reviewedAt: now,
        reviewedByUserId: reviewer?.id ?? null,
        reviewNote: reviewer ? "Seed demo venue approved" : null,
      };

      let [venue] = await db.select({ id: venues.id }).from(venues)
        .where(and(eq(venues.ownerUserId, owner.id), eq(venues.name, fixture.name)));
      if (!venue) {
        [venue] = await db.insert(venues).values(venueValues).returning({ id: venues.id });
        console.log(`created venue ${fixture.name} id=${venue.id}`);
      } else {
        await db.update(venues).set(venueValues).where(eq(venues.id, venue.id));
      }

      for (const courtFixture of fixture.courts) {
        let [court] = await db.select({ id: courts.id }).from(courts)
          .where(and(eq(courts.venueId, venue.id), eq(courts.name, courtFixture.name)));
        if (!court) {
          [court] = await db.insert(courts).values({
            venueId: venue.id,
            sportId: sport.id,
            name: courtFixture.name,
            surfaceType: courtFixture.surfaceType,
            status: "ACTIVE",
          }).returning({ id: courts.id });
          console.log(`created court ${fixture.name} / ${courtFixture.name} id=${court.id}`);
        } else {
          await db.update(courts).set({
            status: "ACTIVE",
            sportId: sport.id,
            surfaceType: courtFixture.surfaceType,
          }).where(eq(courts.id, court.id));
        }

        for (let day = 0; day < SLOT_DAYS; day += 1) {
          const date = vietnamDate(day);
          for (const hour of SLOT_HOURS) {
            const startsAt = new Date(`${date}T${String(hour).padStart(2, "0")}:00:00+07:00`);
            const endsAt = new Date(startsAt.getTime() + SLOT_DURATION_MINUTES * 60_000);
            if (startsAt <= now) continue;
            const [existing] = await db.select({ id: courtSlots.id }).from(courtSlots)
              .where(and(eq(courtSlots.courtId, court.id), eq(courtSlots.startsAt, startsAt)));
            if (existing) continue;
            await db.insert(courtSlots).values({
              courtId: court.id,
              startsAt,
              endsAt,
              price: String(courtFixture.price),
            });
            insertedSlots += 1;
          }
        }
      }
    }
    console.log(`seeded venues=${fixtures.length}, new slots=${insertedSlots}`);
  });
}

seedVenues().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
