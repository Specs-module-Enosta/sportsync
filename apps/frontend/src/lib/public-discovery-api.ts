import { validUuid } from "./matches-api";
import type { PublicSportCode } from "./guest-format";

const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface PublicTeam {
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
}

export interface PublicTeamMember {
  displayName: string;
  status: string;
  isHost: boolean;
}

export interface PublicTeamContribution {
  displayName: string;
  amount: number;
  paidAt: string;
}

export interface PublicTeamDetail extends PublicTeam {
  collectedAmount: number;
  members: PublicTeamMember[];
  contributions: PublicTeamContribution[];
}

export interface PublicSos {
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
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function invalid(): never {
  throw new Error("Dữ liệu đội công khai không hợp lệ.");
}

function text(value: unknown): string {
  if (typeof value !== "string") invalid();
  return value;
}

function integer(value: unknown, min = 0): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min) invalid();
  return value;
}

function numeric(value: unknown, min = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min) invalid();
  return value;
}

function isoDate(value: unknown): string {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) invalid();
  return value;
}

function parseTeamFields(value: Record<string, unknown>) {
  return {
    sportCode: text(value.sportCode),
    sportName: text(value.sportName),
    venueName: text(value.venueName),
    areaName: text(value.areaName),
    city: text(value.city),
    courtName: text(value.courtName),
    startsAt: isoDate(value.startsAt),
    endsAt: isoDate(value.endsAt),
    cutoffAt: isoDate(value.cutoffAt),
    minPlayers: integer(value.minPlayers, 1),
    maxPlayers: integer(value.maxPlayers, 1),
    activePlayers: integer(value.activePlayers),
    depositAmount: integer(value.depositAmount),
    courtPrice: integer(value.courtPrice),
    minLevel: numeric(value.minLevel),
    maxLevel: numeric(value.maxLevel),
    hostName: text(value.hostName),
  };
}

function parseTeam(value: unknown): PublicTeam {
  if (!isRecord(value) || typeof value.id !== "string" || !validUuid(value.id)) invalid();
  const fields = parseTeamFields(value);
  if (fields.activePlayers > fields.maxPlayers || fields.minPlayers > fields.maxPlayers) invalid();
  return {
    id: value.id,
    ...fields,
    status: text(value.status),
  };
}

function parseSos(value: unknown): PublicSos {
  if (!isRecord(value) || typeof value.id !== "string" || !validUuid(value.id) ||
      typeof value.matchRoomId !== "string" || !validUuid(value.matchRoomId)) invalid();
  return {
    id: value.id,
    matchRoomId: value.matchRoomId,
    neededPlayers: integer(value.neededPlayers, 1),
    radiusKm: integer(value.radiusKm, 1),
    distanceKm: value.distanceKm === null ? null : numeric(value.distanceKm),
    createdAt: isoDate(value.createdAt),
    ...parseTeamFields(value),
  };
}

function parseMember(value: unknown): PublicTeamMember {
  if (!isRecord(value)) invalid();
  if (typeof value.isHost !== "boolean") invalid();
  return {
    displayName: text(value.displayName),
    status: text(value.status),
    isHost: value.isHost,
  };
}

function parseContribution(value: unknown): PublicTeamContribution {
  if (!isRecord(value)) invalid();
  return {
    displayName: text(value.displayName),
    amount: integer(value.amount),
    paidAt: isoDate(value.paidAt),
  };
}

async function readError(response: Response, fallback: string): Promise<never> {
  let message = fallback;
  try {
    const body: unknown = await response.json();
    if (isRecord(body) && typeof body.error === "string") {
      if (body.error === "Team not found") message = "Không tìm thấy đội hoặc đội đã đóng đăng ký.";
      else if (body.error === "Invalid id" || body.error === "Invalid query") message = "Yêu cầu không hợp lệ.";
      else message = body.error;
    }
  } catch {
    // Keep the fallback message for non-JSON errors.
  }
  throw new Error(message);
}

export interface PublicTeamFilters {
  search?: string;
  sport?: PublicSportCode;
}

export async function getPublicTeams(filters: PublicTeamFilters = {}, signal?: AbortSignal): Promise<PublicTeam[]> {
  const params = new URLSearchParams();
  const search = filters.search?.trim();
  if (search) params.set("search", search);
  if (filters.sport) params.set("sport", filters.sport);
  const query = params.toString();
  const response = await fetch(`${API_BASE}/public/teams${query ? `?${query}` : ""}`, { signal });
  if (!response.ok) return readError(response, `Không thể tải danh sách đội (${response.status}).`);
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Dữ liệu đội công khai không hợp lệ.");
  }
  if (!isRecord(body) || !Array.isArray(body.teams)) invalid();
  return body.teams.map(parseTeam);
}

export async function getPublicTeam(id: string, signal?: AbortSignal): Promise<PublicTeamDetail> {
  if (!validUuid(id)) throw new Error("Mã đội không hợp lệ.");
  const response = await fetch(`${API_BASE}/public/teams/${encodeURIComponent(id)}`, { signal });
  if (!response.ok) return readError(response, `Không thể tải chi tiết đội (${response.status}).`);
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Dữ liệu đội công khai không hợp lệ.");
  }
  if (!isRecord(body) || !isRecord(body.team) || body.team.id !== id ||
      !Array.isArray(body.team.members) || !Array.isArray(body.team.contributions)) invalid();
  const team = parseTeam(body.team);
  return {
    ...team,
    collectedAmount: integer(body.team.collectedAmount),
    members: body.team.members.map(parseMember),
    contributions: body.team.contributions.map(parseContribution),
  };
}

export interface PublicSosFilters {
  sport?: PublicSportCode;
  radius?: 2 | 5 | 10;
  lat?: number;
  lng?: number;
}

export async function getPublicSos(filters: PublicSosFilters = {}, signal?: AbortSignal): Promise<PublicSos[]> {
  const params = new URLSearchParams();
  if (filters.sport) params.set("sport", filters.sport);
  if (filters.radius) params.set("radius", String(filters.radius));
  if (filters.lat !== undefined && filters.lng !== undefined) {
    params.set("lat", String(filters.lat));
    params.set("lng", String(filters.lng));
  }
  const query = params.toString();
  const response = await fetch(`${API_BASE}/public/sos${query ? `?${query}` : ""}`, { signal });
  if (!response.ok) return readError(response, `Không thể tải danh sách SOS (${response.status}).`);
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Dữ liệu SOS công khai không hợp lệ.");
  }
  if (!isRecord(body) || !Array.isArray(body.requests)) invalid();
  return body.requests.map(parseSos);
}
