import { sql } from "drizzle-orm";
import type { Db } from "../../../db/client.js";
import {
  courtBookings,
  courtSlots,
  courts,
  matchParticipants,
  matchPayments,
  matchRooms,
  sports,
  urgentPlayerRequests,
  users,
  venues,
} from "../../../db/schema/index.js";
import type { PublicSosQuery, PublicTeamQuery } from "./public-discovery.schema.js";

export type PublicTeam = {
  id: string;
  sportCode: string;
  sportName: string;
  venueName: string;
  areaName: string;
  city: string;
  courtName: string;
  startsAt: string;
  endsAt: string;
  cutoffAt: string;
  minPlayers: number;
  maxPlayers: number;
  activePlayers: number;
  depositAmount: number;
  courtPrice: number;
  minLevel: number;
  maxLevel: number;
  status: string;
  hostName: string;
};

export type PublicTeamMember = {
  displayName: string;
  status: string;
  isHost: boolean;
};

export type PublicTeamContribution = {
  displayName: string;
  amount: number;
  paidAt: string;
};

export type PublicTeamDetail = PublicTeam & {
  collectedAmount: number;
  members: PublicTeamMember[];
  contributions: PublicTeamContribution[];
};

export type PublicSos = {
  id: string;
  matchRoomId: string;
  neededPlayers: number;
  radiusKm: number;
  distanceKm: number | null;
  createdAt: string;
  sportCode: string;
  sportName: string;
  venueName: string;
  areaName: string;
  city: string;
  courtName: string;
  startsAt: string;
  endsAt: string;
  cutoffAt: string;
  minPlayers: number;
  maxPlayers: number;
  activePlayers: number;
  depositAmount: number;
  courtPrice: number;
  minLevel: number;
  maxLevel: number;
  hostName: string;
};

type RawTeamRow = {
  id: string;
  sportCode: string;
  sportName: string;
  venueName: string;
  areaName: string;
  city: string;
  courtName: string;
  startsAt: Date | string;
  endsAt: Date | string;
  cutoffAt: Date | string;
  minPlayers: number | string;
  maxPlayers: number | string;
  activePlayers: number | string;
  depositAmount: number | string;
  courtPrice: number | string;
  minLevel: number | string;
  maxLevel: number | string;
  status: string;
  hostName: string | null;
};

type RawTeamDetailRow = RawTeamRow & { collectedAmount: number | string };
type RawMemberRow = { displayName: string | null; status: string; isHost: boolean };
type RawContributionRow = { displayName: string | null; amount: number | string; paidAt: Date | string };
type RawSosRow = {
  id: string;
  matchRoomId: string;
  neededPlayers: number | string;
  radiusKm: number | string;
  distanceKm: number | string | null;
  createdAt: Date | string;
  sportCode: string;
  sportName: string;
  venueName: string;
  areaName: string;
  city: string;
  courtName: string;
  startsAt: Date | string;
  endsAt: Date | string;
  cutoffAt: Date | string;
  minPlayers: number | string;
  maxPlayers: number | string;
  activePlayers: number | string;
  depositAmount: number | string;
  courtPrice: number | string;
  minLevel: number | string;
  maxLevel: number | string;
  hostName: string | null;
};

const iso = (value: Date | string) => new Date(value).toISOString();

function activePlayersCte(now: Date) {
  return sql`active AS (
    SELECT ${matchParticipants.matchRoomId} AS match_room_id,
      count(*)::int AS active_players
    FROM ${matchParticipants}
    WHERE ${matchParticipants.status} = 'PAID'
      OR (${matchParticipants.status} = 'HOLD' AND ${matchParticipants.holdExpiresAt} > ${now})
    GROUP BY ${matchParticipants.matchRoomId}
  )`;
}

function teamJoins() {
  return sql`
    FROM ${matchRooms}
    JOIN ${courtBookings} ON ${courtBookings.id} = ${matchRooms.courtBookingId}
    JOIN ${courtSlots} ON ${courtSlots.id} = ${courtBookings.courtSlotId}
    JOIN ${courts} ON ${courts.id} = ${courtSlots.courtId}
    JOIN ${venues} ON ${venues.id} = ${courts.venueId}
    JOIN ${sports} ON ${sports.id} = ${courts.sportId}
    JOIN ${users} ON ${users.id} = ${matchRooms.hostUserId}
    LEFT JOIN active ON active.match_room_id = ${matchRooms.id}
  `;
}

function teamPublicConditions(now: Date) {
  return sql`
    ${matchRooms.status} = 'OPEN'
    AND ${matchRooms.cutoffAt} > ${now}
    AND ${courtSlots.startsAt} > ${now}
    AND ${matchRooms.hiddenAt} IS NULL
    AND ${matchRooms.depositAmount} IS NOT NULL
    AND ${matchRooms.courtPrice} IS NOT NULL
    AND ${venues.status} = 'ACTIVE'
    AND ${courts.status} = 'ACTIVE'
    AND ${sports.isActive} = true
    AND ${sports.code} IN ('BADMINTON', 'PICKLEBALL', 'FOOTBALL')
  `;
}

const teamPublicColumns = sql`
  ${matchRooms.id} AS id,
  ${sports.code} AS "sportCode",
  ${sports.name} AS "sportName",
  ${venues.name} AS "venueName",
  ${venues.areaName} AS "areaName",
  ${venues.city} AS city,
  ${courts.name} AS "courtName",
  ${courtSlots.startsAt} AS "startsAt",
  ${courtSlots.endsAt} AS "endsAt",
  ${matchRooms.cutoffAt} AS "cutoffAt",
  ${matchRooms.minPlayers} AS "minPlayers",
  ${matchRooms.maxPlayers} AS "maxPlayers",
  coalesce(active.active_players, 0)::int AS "activePlayers",
  ${matchRooms.depositAmount} AS "depositAmount",
  ${matchRooms.courtPrice} AS "courtPrice",
  ${matchRooms.minLevel} AS "minLevel",
  ${matchRooms.maxLevel} AS "maxLevel",
  ${matchRooms.status} AS status,
  ${users.displayName} AS "hostName"
`;

function mapTeamRow(row: RawTeamRow): PublicTeam {
  return {
    id: row.id,
    sportCode: row.sportCode,
    sportName: row.sportName,
    venueName: row.venueName,
    areaName: row.areaName,
    city: row.city,
    courtName: row.courtName,
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
    cutoffAt: iso(row.cutoffAt),
    minPlayers: Number(row.minPlayers),
    maxPlayers: Number(row.maxPlayers),
    activePlayers: Number(row.activePlayers),
    depositAmount: Number(row.depositAmount),
    courtPrice: Number(row.courtPrice),
    minLevel: Number(row.minLevel),
    maxLevel: Number(row.maxLevel),
    status: row.status,
    hostName: row.hostName ?? "",
  };
}

export function publicTeamsStatement(input: PublicTeamQuery, now: Date, viewerId?: string) {
  return sql`
    WITH ${activePlayersCte(now)}
    SELECT ${teamPublicColumns}
    ${teamJoins()}
    WHERE ${teamPublicConditions(now)}
      AND coalesce(active.active_players, 0) < ${matchRooms.maxPlayers}
      ${input.sport ? sql`AND ${sports.code} = ${input.sport}` : sql``}
      ${viewerId ? sql`AND NOT EXISTS (SELECT 1 FROM match_participants p
        WHERE p.match_room_id = ${matchRooms.id} AND p.user_id = ${viewerId}
        AND (p.status = 'PAID' OR (p.status = 'HOLD' AND p.hold_expires_at > ${now})))` : sql``}
      ${input.search ? sql`AND (
        position(lower(${input.search}) in lower(${sports.name})) > 0
        OR position(lower(${input.search}) in lower(${venues.name})) > 0
        OR position(lower(${input.search}) in lower(${venues.areaName})) > 0
        OR position(lower(${input.search}) in lower(${venues.city})) > 0
        OR position(lower(${input.search}) in lower(${courts.name})) > 0
      )` : sql``}
    ORDER BY ${courtSlots.startsAt}, ${matchRooms.id}
    LIMIT 100
  `;
}

export function publicTeamDetailStatement(id: string, now: Date) {
  return sql`
    WITH ${activePlayersCte(now)}
    SELECT ${teamPublicColumns},
      (
        SELECT coalesce(sum(${matchPayments.amount}), 0)::int
        FROM ${matchPayments}
        WHERE ${matchPayments.matchRoomId} = ${matchRooms.id}
          AND ${matchPayments.kind} = 'DEPOSIT'
          AND ${matchPayments.status} = 'PAID'
      ) AS "collectedAmount"
    ${teamJoins()}
    WHERE ${matchRooms.id} = ${id}
      AND ${teamPublicConditions(now)}
  `;
}

export function publicTeamMembersStatement(id: string, now: Date) {
  return sql`
    WITH active_parts AS (
      SELECT DISTINCT ON (${matchParticipants.userId}) ${matchParticipants.userId} AS user_id,
        ${matchParticipants.status} AS status,
        ${matchParticipants.joinedAt} AS joined_at
      FROM ${matchParticipants}
      WHERE ${matchParticipants.matchRoomId} = ${id}
        AND (
          ${matchParticipants.status} = 'PAID'
          OR (${matchParticipants.status} = 'HOLD' AND ${matchParticipants.holdExpiresAt} > ${now})
        )
      ORDER BY ${matchParticipants.userId}, ${matchParticipants.joinedAt} DESC
    )
    SELECT ${users.displayName} AS "displayName",
      active_parts.status AS status,
      (active_parts.user_id = ${matchRooms.hostUserId}) AS "isHost"
    FROM active_parts
    JOIN ${matchRooms} ON ${matchRooms.id} = ${id}
    JOIN ${users} ON ${users.id} = active_parts.user_id
    ORDER BY "isHost" DESC, active_parts.joined_at ASC, ${users.displayName} ASC
  `;
}

export function publicTeamContributionsStatement(id: string) {
  return sql`
    SELECT ${users.displayName} AS "displayName",
      ${matchPayments.amount} AS amount,
      coalesce(${matchPayments.paidAt}, ${matchPayments.createdAt}) AS "paidAt"
    FROM ${matchPayments}
    JOIN ${users} ON ${users.id} = ${matchPayments.userId}
    WHERE ${matchPayments.matchRoomId} = ${id}
      AND ${matchPayments.kind} = 'DEPOSIT'
      AND ${matchPayments.status} = 'PAID'
    ORDER BY ${matchPayments.paidAt} DESC NULLS LAST, ${matchPayments.createdAt} DESC
    LIMIT 50
  `;
}

export async function findPublicTeams(db: Db, input: PublicTeamQuery, now: Date,
  viewerId?: string): Promise<PublicTeam[]> {
  const result = await db.execute(publicTeamsStatement(input, now, viewerId));
  return (result.rows as RawTeamRow[]).map(mapTeamRow);
}

export async function findPublicTeam(db: Db, id: string, now: Date): Promise<PublicTeamDetail | null> {
  const result = await db.execute(publicTeamDetailStatement(id, now));
  const row = (result.rows as RawTeamDetailRow[])[0];
  if (!row) return null;
  const memberResult = await db.execute(publicTeamMembersStatement(id, now));
  const contributionResult = await db.execute(publicTeamContributionsStatement(id));
  return {
    ...mapTeamRow(row),
    collectedAmount: Number(row.collectedAmount),
    members: (memberResult.rows as RawMemberRow[]).map((member) => ({
      displayName: member.displayName ?? "",
      status: member.status,
      isHost: Boolean(member.isHost),
    })),
    contributions: (contributionResult.rows as RawContributionRow[]).map((contribution) => ({
      displayName: contribution.displayName ?? "",
      amount: Number(contribution.amount),
      paidAt: iso(contribution.paidAt),
    })),
  };
}

export function publicSosStatement(input: PublicSosQuery, now: Date) {
  const located = input.lat !== undefined && input.lng !== undefined;
  return sql`
    WITH ${activePlayersCte(now)}
    SELECT ${urgentPlayerRequests.id} AS id,
      ${urgentPlayerRequests.matchRoomId} AS "matchRoomId",
      ${urgentPlayerRequests.neededPlayers} AS "neededPlayers",
      ${urgentPlayerRequests.radiusKm} AS "radiusKm",
      ${located ? sql`round(distance.distance_km::numeric, 1)` : sql`NULL::numeric`} AS "distanceKm",
      ${urgentPlayerRequests.createdAt} AS "createdAt",
      ${sports.code} AS "sportCode",
      ${sports.name} AS "sportName",
      ${venues.name} AS "venueName",
      ${venues.areaName} AS "areaName",
      ${venues.city} AS city,
      ${courts.name} AS "courtName",
      ${courtSlots.startsAt} AS "startsAt",
      ${courtSlots.endsAt} AS "endsAt",
      ${matchRooms.cutoffAt} AS "cutoffAt",
      ${matchRooms.minPlayers} AS "minPlayers",
      ${matchRooms.maxPlayers} AS "maxPlayers",
      coalesce(active.active_players, 0)::int AS "activePlayers",
      ${matchRooms.depositAmount} AS "depositAmount",
      ${matchRooms.courtPrice} AS "courtPrice",
      ${matchRooms.minLevel} AS "minLevel",
      ${matchRooms.maxLevel} AS "maxLevel",
      ${users.displayName} AS "hostName"
    FROM ${urgentPlayerRequests}
    JOIN ${matchRooms} ON ${matchRooms.id} = ${urgentPlayerRequests.matchRoomId}
    JOIN ${courtBookings} ON ${courtBookings.id} = ${matchRooms.courtBookingId}
    JOIN ${courtSlots} ON ${courtSlots.id} = ${courtBookings.courtSlotId}
    JOIN ${courts} ON ${courts.id} = ${courtSlots.courtId}
    JOIN ${venues} ON ${venues.id} = ${courts.venueId}
    JOIN ${sports} ON ${sports.id} = ${courts.sportId}
    JOIN ${users} ON ${users.id} = ${matchRooms.hostUserId}
    LEFT JOIN active ON active.match_room_id = ${matchRooms.id}
    ${located ? sql`CROSS JOIN LATERAL (
      SELECT 6371 * 2 * asin(sqrt(least(1, greatest(0,
        power(sin(radians(${venues.latitude} - ${input.lat}) / 2), 2)
        + cos(radians(${input.lat})) * cos(radians(${venues.latitude}))
        * power(sin(radians(${venues.longitude} - ${input.lng}) / 2), 2)
      )))) AS distance_km
    ) distance` : sql``}
    WHERE ${urgentPlayerRequests.status} = 'OPEN'
      AND ${teamPublicConditions(now)}
      AND coalesce(active.active_players, 0) < ${matchRooms.maxPlayers}
      ${input.sport ? sql`AND ${sports.code} = ${input.sport}` : sql``}
      ${located ? sql`AND ${venues.latitude} IS NOT NULL AND ${venues.longitude} IS NOT NULL
        AND distance.distance_km <= ${urgentPlayerRequests.radiusKm}
        ${input.radius ? sql`AND distance.distance_km <= ${input.radius}` : sql``}`
        : input.radius ? sql`AND ${urgentPlayerRequests.radiusKm} <= ${input.radius}` : sql``}
    ORDER BY ${courtSlots.startsAt}, ${urgentPlayerRequests.createdAt}, ${urgentPlayerRequests.id}
    LIMIT 100
  `;
}

export async function findPublicSos(db: Db, input: PublicSosQuery, now: Date): Promise<PublicSos[]> {
  const result = await db.execute(publicSosStatement(input, now));
  return (result.rows as RawSosRow[]).map((row) => ({
    id: row.id,
    matchRoomId: row.matchRoomId,
    neededPlayers: Number(row.neededPlayers),
    radiusKm: Number(row.radiusKm),
    distanceKm: row.distanceKm === null ? null : Number(row.distanceKm),
    createdAt: iso(row.createdAt),
    sportCode: row.sportCode,
    sportName: row.sportName,
    venueName: row.venueName,
    areaName: row.areaName,
    city: row.city,
    courtName: row.courtName,
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
    cutoffAt: iso(row.cutoffAt),
    minPlayers: Number(row.minPlayers),
    maxPlayers: Number(row.maxPlayers),
    activePlayers: Number(row.activePlayers),
    depositAmount: Number(row.depositAmount),
    courtPrice: Number(row.courtPrice),
    minLevel: Number(row.minLevel),
    maxLevel: Number(row.maxLevel),
    hostName: row.hostName ?? "",
  }));
}
