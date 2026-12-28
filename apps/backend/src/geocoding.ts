export type GeocodeResult = { latitude: number; longitude: number };

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function validCoordinates(latitude: unknown, longitude: unknown): GeocodeResult | null {
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { latitude, longitude };
}

// Nominatim public service: serialize requests within this runtime to respect its 1 req/s limit.
// Coordinates are persisted by the caller so repeat page views do not repeat lookups.
let nextRequestAt = 0;
let queue: Promise<void> = Promise.resolve();

export async function geocodeAddress(
  address: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GeocodeResult | null> {
  const query = address.trim();
  if (!query) return null;
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "vn");
  url.searchParams.set("accept-language", "vi");
  const previous = queue;
  let release!: () => void;
  queue = new Promise<void>((resolve) => { release = resolve; });
  try {
    await previous;
    const wait = Math.max(0, nextRequestAt - Date.now());
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    nextRequestAt = Date.now() + 1100;
    const response = await fetchImpl(url, {
      headers: { "User-Agent": "SportSync venue map (https://github.com/Specs-module-Enosta/sportsync)", "Accept": "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const body: unknown = await response.json();
    if (!Array.isArray(body)) return null;
    const first = body[0];
    if (!isRecord(first) || typeof first.lat !== "string" || typeof first.lon !== "string") return null;
    return validCoordinates(Number(first.lat), Number(first.lon));
  } catch {
    return null;
  } finally {
    release();
  }
}
