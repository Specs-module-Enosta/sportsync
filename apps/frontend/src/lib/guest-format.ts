import { formatVietnamTimeRange } from "./courts-api";

const TZ = "Asia/Ho_Chi_Minh";

export type PublicSportCode = "BADMINTON" | "PICKLEBALL" | "FOOTBALL";

export const PUBLIC_SPORTS: { code: PublicSportCode; label: string }[] = [
  { code: "BADMINTON", label: "Cầu lông" },
  { code: "PICKLEBALL", label: "Pickleball" },
  { code: "FOOTBALL", label: "Bóng đá" },
];

export const SPORT_IMAGES: Record<PublicSportCode, string> = {
  BADMINTON: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80&auto=format&fit=crop",
  PICKLEBALL: "https://images.unsplash.com/photo-1693142518820-78d7a05f1546?w=1200&q=80&auto=format&fit=crop",
  FOOTBALL: "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=1200&q=80&auto=format&fit=crop",
};

export const SPORT_BANNER_IMAGES: Record<PublicSportCode, string> = {
  BADMINTON: "https://images.unsplash.com/photo-1793312523809-c4022dfdd3e0?auto=format&fit=crop&w=1600&q=80",
  PICKLEBALL: "https://images.unsplash.com/photo-1756477558468-b3e485757470?auto=format&fit=crop&w=1600&q=80",
  FOOTBALL: "https://images.unsplash.com/photo-1779142074267-2afb30799f73?auto=format&fit=crop&w=1600&q=80",
};

export function isPublicSport(value: string | null | undefined): value is PublicSportCode {
  return value === "BADMINTON" || value === "PICKLEBALL" || value === "FOOTBALL";
}

export function sportLabel(code: string | null | undefined, fallback = ""): string {
  return PUBLIC_SPORTS.find((item) => item.code === code)?.label ?? fallback;
}

export function sportVariant(code: string | null | undefined): "badminton" | "pickleball" | "football" | "brand" {
  if (code === "BADMINTON") return "badminton";
  if (code === "PICKLEBALL") return "pickleball";
  if (code === "FOOTBALL") return "football";
  return "brand";
}

export function sportBadgeClass(code: string | null | undefined): string {
  if (code === "FOOTBALL") return "text-[#175bd8] bg-[#eff8ff]";
  if (code === "PICKLEBALL") return "text-[#087443] bg-[#e9f8f1]";
  return "text-[#087443] bg-[#e9f8f1]";
}

export function sportImage(code: string | null | undefined): string {
  return SPORT_IMAGES[isPublicSport(code) ? code : "BADMINTON"];
}

export function sportBannerImage(code: string | null | undefined): string {
  return SPORT_BANNER_IMAGES[isPublicSport(code) ? code : "BADMINTON"];
}

export function levelLabel(minLevel: number, maxLevel: number): string {
  if (minLevel <= 0 && maxLevel >= 9.9) return "Mọi trình độ";
  if (maxLevel <= 4) return "Mới chơi";
  if (minLevel >= 7) return "Khá";
  return "Trung bình";
}

const pad = (value: number) => String(value).padStart(2, "0");

function validDate(iso: string): Date | null {
  if (!iso || !Number.isFinite(Date.parse(iso))) return null;
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) ? date : null;
}

function vnDateKey(value: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(value);
}

export function formatVnShortDate(iso: string): string {
  const date = validDate(iso);
  if (!date) return "Chưa có";
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "short", day: "2-digit", month: "2-digit", timeZone: TZ,
  }).format(date);
}

export function formatVnLongDate(iso: string): string {
  const date = validDate(iso);
  if (!date) return "Chưa có";
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", timeZone: TZ,
  }).format(date);
}

export function formatVnTimeRange(startsAt: string, endsAt: string): string {
  const start = validDate(startsAt);
  const end = validDate(endsAt);
  if (!start || !end) return "Chưa có giờ";
  return formatVietnamTimeRange(startsAt, endsAt);
}

export function formatVnDateTimeShort(iso: string): string {
  const date = validDate(iso);
  if (!date) return "Chưa có";
  const day = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric", timeZone: TZ,
  }).format(date);
  const time = new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ,
  }).format(date);
  return `${day} · ${time}`;
}

export function formatDeadline(iso: string): string {
  return formatVnDateTimeShort(iso);
}

export function dayPrefix(iso: string, nowMs: number): string {
  const date = validDate(iso);
  if (!date) return "Chưa có";
  const now = new Date(nowMs);
  const isoDay = vnDateKey(date);
  if (isoDay === vnDateKey(now)) return "Hôm nay";
  const tomorrow = new Date(nowMs + 24 * 60 * 60_000);
  if (isoDay === vnDateKey(tomorrow)) return "Ngày mai";
  return formatVnShortDate(iso);
}

export function relativeStartLabel(iso: string, nowMs: number): string {
  const date = validDate(iso);
  if (!date) return "Sắp bắt đầu";
  const minutes = Math.ceil((date.getTime() - nowMs) / 60_000);
  if (minutes <= 0) return "Sắp bắt đầu";
  if (minutes < 60) return `Bắt đầu sau ${minutes} phút`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `Bắt đầu sau ${hours} giờ${rest ? ` ${rest} phút` : ""}`;
}

export function remainingDuration(iso: string, nowMs: number): string {
  const date = validDate(iso);
  if (!date) return "Đã hết hạn";
  const minutes = Math.floor((date.getTime() - nowMs) / 60_000);
  if (minutes <= 0) return "Đã hết hạn";
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const rest = minutes % 60;
  if (days > 0) return `Còn ${pad(days)} ngày ${pad(hours)} giờ`;
  if (hours > 0) return `Còn ${pad(hours)} giờ ${pad(rest)} phút`;
  return `Còn ${pad(rest)} phút`;
}
