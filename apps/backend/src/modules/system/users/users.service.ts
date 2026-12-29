import type { Db } from "../../../db/client.js";
import { AppError } from "../../../errors.js";
import type { AuthUser } from "../../../types.js";
import { findPlayerProfile, findUserById, updatePlayerProfile } from "./users.repository.js";
import type { PlayerProfileInput } from "./users.schema.js";

export async function getUser(db: Db, id: string, viewer: AuthUser) {
  if (viewer.id !== id && viewer.role !== "ADMIN") {
    throw new AppError(403, "Forbidden");
  }

  const user = await findUserById(db, id);
  if (!user) throw new AppError(404, "User not found");
  return { id: user.id, reputation_score: user.reputationScore };
}

function requirePlayer(viewer: AuthUser) {
  if (viewer.role !== "PLAYER") throw new AppError(403, "Forbidden");
}

export async function getOwnProfile(db: Db, viewer: AuthUser) {
  requirePlayer(viewer);
  const profile = await findPlayerProfile(db, viewer.id);
  if (!profile) throw new AppError(404, "User not found");
  return { profile };
}

export async function updateOwnProfile(db: Db, viewer: AuthUser, input: PlayerProfileInput) {
  requirePlayer(viewer);
  const profile = await updatePlayerProfile(db, viewer.id, {
    displayName: input.displayName,
    bio: input.bio,
    readyToPlay: input.readyToPlay,
  });
  if (!profile) throw new AppError(404, "User not found");
  return { profile };
}
