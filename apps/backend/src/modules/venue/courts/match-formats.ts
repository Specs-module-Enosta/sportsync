export const MATCH_FORMATS_BY_SPORT: Record<string, readonly string[]> = {
  BADMINTON: ["1v1", "2v2"],
  PICKLEBALL: ["1v1", "2v2"],
  FOOTBALL: ["5v5", "7v7", "11v11"],
};

export function areMatchFormatsValid(sportCode: string, formats: string[]): boolean {
  const allowed = MATCH_FORMATS_BY_SPORT[sportCode];
  return Boolean(allowed) && formats.length > 0 &&
    new Set(formats).size === formats.length &&
    formats.every((format) => allowed!.includes(format));
}
