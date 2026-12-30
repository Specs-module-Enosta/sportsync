import { eq } from "drizzle-orm";
import type { Db } from "../../../db/client.js";
import { users } from "../../../db/schema/index.js";

export async function findUserById(db: Db, id: string) {
  const [user] = await db
    .select({ id: users.id, reputationScore: users.reputationScore })
    .from(users)
    .where(eq(users.id, id));
  return user;
}

const profileColumns = {
  displayName: users.displayName,
  bio: users.bio,
  readyToPlay: users.readyToPlay,
};

export async function findPlayerProfile(db: Db, id: string) {
  const [profile] = await db.select(profileColumns).from(users).where(eq(users.id, id));
  return profile;
}

export async function updatePlayerProfile(
  db: Db,
  id: string,
  profile: { displayName: string; bio: string; readyToPlay: boolean },
) {
  const [updated] = await db.update(users).set({
    displayName: profile.displayName,
    bio: profile.bio,
    readyToPlay: profile.readyToPlay,
    updatedAt: new Date(),
  }).where(eq(users.id, id)).returning(profileColumns);
  return updated;
}
