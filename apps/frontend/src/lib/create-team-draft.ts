import type { MatchSportCode } from "./matches-api";

const STORAGE_KEY = "sportsync.create-team-draft.v1";

export interface PartnerLocationDraft {
  locationType: "PARTNER_VENUE";
  venueId: string;
  venueName: string;
  venueAddress: string;
  date: string;
  courtSlotId: string;
  courtSlotIds?: string[];
  courtName: string;
  sportCode: string;
  startsAt: string;
  endsAt: string;
  price: number;
}

export type CreateTeamLocationDraft = PartnerLocationDraft;

export type TeamPlayType = "FIND_PLAYERS" | "FRIENDLY";
export type TeamLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ANY";
export type MatchFormat = "1v1" | "2v2" | "5v5" | "7v7" | "11v11";

export interface MatchFormatOption {
  code: MatchFormat;
  label: string;
  players: number;
}

// Formats follow the court configuration used by venue owners (MATCH_FORMATS_BY_SPORT on the server).
export const MATCH_FORMATS_BY_SPORT: Record<MatchSportCode, MatchFormatOption[]> = {
  BADMINTON: [
    { code: "1v1", label: "1 vs 1", players: 2 },
    { code: "2v2", label: "2 vs 2", players: 4 },
  ],
  PICKLEBALL: [
    { code: "1v1", label: "1 vs 1", players: 2 },
    { code: "2v2", label: "2 vs 2", players: 4 },
  ],
  FOOTBALL: [
    { code: "5v5", label: "5 vs 5", players: 10 },
    { code: "7v7", label: "7 vs 7", players: 14 },
    { code: "11v11", label: "11 vs 11", players: 22 },
  ],
};

export function matchFormatOption(sportCode: MatchSportCode | undefined, format: string | undefined): MatchFormatOption | undefined {
  if (!sportCode || !format) return undefined;
  return MATCH_FORMATS_BY_SPORT[sportCode]?.find((option) => option.code === format);
}

export function matchFormatLabel(format: string | undefined): string {
  switch (format) {
    case "1v1": return "1 vs 1";
    case "2v2": return "2 vs 2";
    case "5v5": return "5 vs 5";
    case "7v7": return "7 vs 7";
    case "11v11": return "11 vs 11";
    default: return format ?? "";
  }
}

export interface CreateTeamDraft {
  ownerUserId?: string;
  sportCode?: MatchSportCode;
  teamName?: string;
  playType?: TeamPlayType;
  level?: TeamLevel;
  description?: string;
  location?: CreateTeamLocationDraft;
  matchFormat?: MatchFormat;
  minPlayers?: number;
  maxPlayers?: number;
}

export function readCreateTeamDraft(): CreateTeamDraft {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" ? value as CreateTeamDraft : {};
  } catch {
    return {};
  }
}

export function saveCreateTeamDraft(patch: Partial<CreateTeamDraft>): void {
  try {
    const next = { ...readCreateTeamDraft(), ...patch };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be unavailable in private mode; the next step then asks for input again.
  }
}

export function clearCreateTeamDraft(): void {
  try {
    const ownerUserId = readCreateTeamDraft().ownerUserId;
    // Keep only the account boundary, so a second team in the same session survives
    // reloads while all previous team fields are reset.
    if (ownerUserId) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ownerUserId }));
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}

export function formatVnd(value: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(value)}đ`;
}

export function formatDateDotTime(value: string | number | Date): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Chưa có";
  const parts = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Ho_Chi_Minh",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("day")}/${get("month")}/${get("year")} · ${get("hour")}:${get("minute")}`;
}

export interface TeamFinanceInput {
  courtPrice: number;
  maxPlayers: number;
  startsAt: string;
  depositAmount: number;
  cutoffMinutes: number;
  settlementTimeoutMinutes: number;
}

export interface TeamFinance {
  hostDeposit: number;
  memberCount: number;
  expectedMemberDeposits: number;
  expectedTotalDeposits: number;
  captainTopUp: number;
  captainTotal: number;
  equalShare: number;
  roundingDifference: number;
  cutoffAt: string;
  settlementDeadline: string;
  depositsExceedCourtPrice: boolean;
}

export function computeTeamFinance(input: TeamFinanceInput): TeamFinance {
  const memberCount = Math.max(0, input.maxPlayers - 1);
  const expectedMemberDeposits = memberCount * input.depositAmount;
  // The captain also pays a deposit, so the top-up only covers what all
  // deposits together do not: court price - (all members x deposit).
  const expectedTotalDeposits = Math.max(0, input.maxPlayers) * input.depositAmount;
  const courtPrice = Math.max(0, input.courtPrice);
  const equalShare = input.maxPlayers > 0
    ? Math.ceil(courtPrice / input.maxPlayers / 1_000) * 1_000
    : 0;
  const startsAtMs = Date.parse(input.startsAt);
  const cutoffMs = startsAtMs - input.cutoffMinutes * 60_000;
  return {
    hostDeposit: input.depositAmount,
    memberCount,
    expectedMemberDeposits,
    expectedTotalDeposits,
    captainTopUp: Math.max(0, courtPrice - expectedTotalDeposits),
    captainTotal: input.depositAmount + Math.max(0, courtPrice - expectedTotalDeposits),
    equalShare,
    roundingDifference: equalShare * input.maxPlayers - courtPrice,
    cutoffAt: new Date(cutoffMs).toISOString(),
    settlementDeadline: new Date(cutoffMs + input.settlementTimeoutMinutes * 60_000).toISOString(),
    depositsExceedCourtPrice: input.maxPlayers * input.depositAmount > courtPrice,
  };
}
