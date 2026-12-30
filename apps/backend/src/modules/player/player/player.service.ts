import { HTTPException } from "hono/http-exception";
import type { Db } from "../../../db/client.js";
import { AppError } from "../../../errors.js";
import { getAppliedSettings } from "../../system/settings/settings.service.js";
import { getMyReviews } from "../reviews/reviews.repository.js";
import * as repository from "./player.repository.js";
import type { PlayerSosCreateInput } from "./player.schema.js";

export type PlayerActor = { id: string; role: string };

const CANCELLED_STATUSES = new Set(["CANCELLED", "CLOSED", "EXPIRED"]);
const UPCOMING_PARTICIPANT_STATUSES = new Set(["HOST", "HOLD", "PAID", "WAITLISTED"]);
const CHECKIN_TOKEN_TTL_SECONDS = 15 * 60;
const CHECKIN_OPEN_BEFORE_MS = 3 * 60 * 60 * 1000;
const CHECKIN_OPEN_AFTER_MS = 24 * 60 * 60 * 1000;

function assertPlayer(actor: PlayerActor) {
  if (actor.role !== "PLAYER") throw new AppError(403, "Forbidden");
}

function requireSecret(env: { AUTH_SECRET?: string }) {
  if (!env.AUTH_SECRET) throw new HTTPException(503, { message: "Authentication is not configured" });
  return env.AUTH_SECRET;
}

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function signCheckinToken(secret: string, matchId: string, expiresAt: Date) {
  return hmacHex(secret, `checkin:${matchId}:${Math.floor(expiresAt.getTime() / 1000)}`)
    .then((signature) => `v1.${Math.floor(expiresAt.getTime() / 1000)}.${signature}`);
}

export async function verifyCheckinToken(secret: string, matchId: string, token: string, now = new Date()) {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const expires = Number(parts[1]);
  if (!Number.isSafeInteger(expires) || expires * 1000 <= now.getTime()) return false;
  if (!/^[0-9a-f]{64}$/.test(parts[2])) return false;
  const expected = await hmacHex(secret, `checkin:${matchId}:${expires}`);
  if (expected.length !== parts[2].length) return false;
  let diff = 0;
  for (let index = 0; index < expected.length; index += 1) {
    diff |= expected.charCodeAt(index) ^ parts[2].charCodeAt(index);
  }
  return diff === 0;
}

function isUpcoming(team: repository.PlayerTeam, now: Date) {
  return Date.parse(team.startsAt) > now.getTime() && !CANCELLED_STATUSES.has(team.status) &&
    (team.participantStatus === null ? false : UPCOMING_PARTICIPANT_STATUSES.has(team.participantStatus));
}

export async function getOverview(db: Db, actor: PlayerActor) {
  assertPlayer(actor);
  const [profile, skills, teams, reviews] = await Promise.all([
    repository.getProfileRow(db, actor.id),
    repository.getSkills(db, actor.id),
    repository.listTeams(db, actor.id),
    getMyReviews(db, actor.id),
  ]);
  const now = new Date();
  const upcoming = teams.filter((team) => isUpcoming(team, now));
  const pendingPayment = upcoming.find((team) => team.participantStatus === "HOLD" &&
    team.paymentStatus === "PENDING" && team.activePlayers < team.maxPlayers) ??
    upcoming.find((team) => team.participantStatus === "HOLD" && team.paymentStatus === "PENDING") ?? null;
  const pendingReviewMatches = [...new Set(reviews.eligible.map((item) => item.matchRoomId))];
  return {
    profile: {
      displayName: profile.displayName,
      bio: profile.bio,
      readyToPlay: profile.readyToPlay,
    },
    reputation: {
      score: profile.reputationScore,
      updatedAt: profile.reputationUpdatedAt,
      delta30d: profile.reputationDelta30d,
    },
    skills,
    upcomingTeams: upcoming.slice(0, 3),
    upcomingCount: upcoming.length,
    pendingReviewCount: pendingReviewMatches.length,
    pendingReviewMatches,
    actionItems: { pendingPayment },
  };
}

export async function getTeams(db: Db, actor: PlayerActor, scope: "all" | "upcoming" | "history") {
  assertPlayer(actor);
  const teams = await repository.listTeams(db, actor.id);
  const now = new Date();
  if (scope === "upcoming") return { teams: teams.filter((team) => isUpcoming(team, now)) };
  if (scope === "history") {
    return {
      teams: teams
        .filter((team) => !isUpcoming(team, now))
        .sort((first, second) => Date.parse(second.startsAt) - Date.parse(first.startsAt)),
    };
  }
  return { teams };
}

export async function getHistory(db: Db, actor: PlayerActor) {
  assertPlayer(actor);
  const [teams, reviews, profile] = await Promise.all([
    repository.listTeams(db, actor.id),
    getMyReviews(db, actor.id),
    repository.getProfileRow(db, actor.id),
  ]);
  const now = new Date();
  const history = teams
    .filter((team) => Date.parse(team.startsAt) <= now.getTime() || CANCELLED_STATUSES.has(team.status))
    .sort((first, second) => Date.parse(second.startsAt) - Date.parse(first.startsAt));
  const counted = history.filter((team) =>
    ["HOST", "PAID", "HOLD"].includes(team.participantStatus ?? "") || team.attendanceStatus !== null);
  const attended = counted.filter((team) => team.attendanceStatus === "PRESENT").length;
  const pendingReviewMatches = [...new Set(reviews.eligible.map((item) => item.matchRoomId))];
  return {
    stats: {
      total: counted.length,
      attended,
      attendanceRate: counted.length > 0 ? Math.round((attended / counted.length) * 1000) / 10 : 0,
      trustScore: profile.reputationScore,
      pendingReviews: pendingReviewMatches.length,
    },
    pendingReviewMatches,
    matches: history,
  };
}

export async function getTeam(db: Db, actor: PlayerActor, roomId: string) {
  assertPlayer(actor);
  return repository.getTeamDetail(db, actor.id, roomId);
}

export async function createCheckinToken(env: { AUTH_SECRET?: string }, db: Db, actor: PlayerActor, roomId: string) {
  assertPlayer(actor);
  const secret = requireSecret(env);
  const room = await repository.getRoomContext(db, roomId);
  if (!room) throw new AppError(404, "Team not found");
  if (room.hostUserId !== actor.id) throw new AppError(403, "Forbidden");
  const now = new Date();
  if (room.startsAt.getTime() + CHECKIN_OPEN_AFTER_MS < now.getTime()) {
    throw new HTTPException(409, { message: "Check-in window is closed" });
  }
  const expiresAt = new Date(now.getTime() + CHECKIN_TOKEN_TTL_SECONDS * 1000);
  const token = await signCheckinToken(secret, roomId, expiresAt);
  return { matchId: roomId, token, expiresAt: expiresAt.toISOString() };
}

export async function checkIn(env: { AUTH_SECRET?: string }, db: Db, actor: PlayerActor, roomId: string, token: string) {
  assertPlayer(actor);
  const secret = requireSecret(env);
  const room = await repository.getRoomContext(db, roomId);
  if (!room) throw new AppError(404, "Team not found");
  const now = new Date();
  if (!(await verifyCheckinToken(secret, roomId, token, now))) {
    throw new HTTPException(400, { message: "Invalid or expired check-in code" });
  }
  if (now.getTime() < room.startsAt.getTime() - CHECKIN_OPEN_BEFORE_MS ||
      now.getTime() > room.startsAt.getTime() + CHECKIN_OPEN_AFTER_MS) {
    throw new HTTPException(409, { message: "Check-in window is closed" });
  }
  const participant = await repository.findActiveParticipant(db, roomId, actor.id);
  if (!participant || !["HOLD", "PAID"].includes(participant.status)) {
    throw new HTTPException(409, { message: "You are not an active member of this team" });
  }
  const attendance = await repository.saveAttendance(db, participant.id, actor.id);
  return {
    attendance: {
      participantId: participant.id,
      matchRoomId: roomId,
      attendanceStatus: attendance.attendanceStatus,
      checkedAt: attendance.checkedAt ? attendance.checkedAt.toISOString() : null,
    },
  };
}

export async function joinWaitlist(db: Db, actor: PlayerActor, roomId: string) {
  assertPlayer(actor);
  const row = await repository.joinWaitlist(db, actor.id, roomId);
  return {
    participant: {
      id: row.id,
      matchRoomId: row.matchRoomId,
      status: row.status,
      waitlistPosition: row.waitlistPosition,
      joinedAt: row.joinedAt.toISOString(),
    },
  };
}

export async function leaveWaitlist(db: Db, actor: PlayerActor, roomId: string) {
  assertPlayer(actor);
  const row = await repository.leaveWaitlist(db, actor.id, roomId);
  return { participant: { id: row.id, matchRoomId: row.matchRoomId, status: row.status } };
}

export async function removeWaitlisted(db: Db, actor: PlayerActor, roomId: string, participantId: string) {
  assertPlayer(actor);
  const row = await repository.removeWaitlisted(db, actor.id, roomId, participantId);
  return { participant: { id: row.id, matchRoomId: row.matchRoomId, status: row.status } };
}

export async function getSkills(db: Db, actor: PlayerActor) {
  assertPlayer(actor);
  return { skills: await repository.getSkills(db, actor.id) };
}

export async function updateSkill(db: Db, actor: PlayerActor, sportCode: string, level: number) {
  assertPlayer(actor);
  return { skill: await repository.upsertSkill(db, actor.id, sportCode, level) };
}

export async function getBookings(db: Db, actor: PlayerActor, bookingId?: string) {
  assertPlayer(actor);
  return { bookings: await repository.listBookings(db, actor.id, bookingId) };
}

export async function getSos(db: Db, actor: PlayerActor) {
  assertPlayer(actor);
  const [requests, settings] = await Promise.all([
    repository.listMySos(db, actor.id),
    getAppliedSettings(db),
  ]);
  return { requests, postingFee: settings.sosPostingFee };
}

export async function createSos(db: Db, actor: PlayerActor, input: PlayerSosCreateInput) {
  assertPlayer(actor);
  const { created: row, feeCharged } = await repository.createSosRequest(db, actor.id, input);
  return {
    sos: {
      id: row.id,
      matchRoomId: row.matchRoomId,
      neededPlayers: row.neededPlayers,
      radiusKm: row.radiusKm,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      feeCharged,
    },
  };
}

export async function closeSos(db: Db, actor: PlayerActor, sosId: string) {
  assertPlayer(actor);
  const row = await repository.closeSos(db, actor.id, sosId);
  return { sos: { id: row.id, status: row.status, closedAt: row.closedAt ? row.closedAt.toISOString() : null } };
}
