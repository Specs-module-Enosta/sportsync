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

async function nominatimRequest(url: URL, fetchImpl: typeof fetch): Promise<unknown> {
  url.searchParams.set("format", "jsonv2");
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
    return await response.json();
  } catch {
    return null;
  } finally {
    release();
  }
}

function searchUrl(query: string): URL {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "vn");
  return url;
}

function coordinatesFromResult(value: unknown): GeocodeResult | null {
  if (!isRecord(value) || typeof value.lat !== "string" || typeof value.lon !== "string") return null;
  return validCoordinates(Number(value.lat), Number(value.lon));
}

export async function geocodeAddress(
  address: string, fetchImpl: typeof fetch = fetch,
): Promise<GeocodeResult | null> {
  const query = address.trim();
  if (!query) return null;
  const body = await nominatimRequest(searchUrl(query), fetchImpl);
  return Array.isArray(body) ? coordinatesFromResult(body[0]) : null;
}

export type GeocodedPlace = GeocodeResult & { address: string; areaName: string; city: string };

function placeFromResult(value: unknown, coordinates?: GeocodeResult): GeocodedPlace | null {
  if (!isRecord(value) || !isRecord(value.address) || value.address.country_code !== "vn") return null;
  const details = value.address;
  const point = coordinates ?? coordinatesFromResult(value);
  const firstText = (keys: string[]) => keys.map((key) => details[key])
    .find((text): text is string => typeof text === "string" && Boolean(text.trim()))?.trim();
  const city = firstText(["city", "town", "municipality", "province", "state"]);
  const areaName = firstText(["city_district", "borough", "suburb", "quarter", "county", "village", "town", "city"]);
  if (!point || !city || !areaName || typeof value.display_name !== "string" || !value.display_name.trim()) return null;
  // Keep the existing venue field limits; never silently truncate a resolved place.
  if (city.length > 120 || areaName.length > 120 || value.display_name.length > 500) return null;
  return { ...point, address: value.display_name.trim(), areaName, city };
}

export async function geocodePlace(query: string, fetchImpl: typeof fetch = fetch): Promise<GeocodedPlace | null> {
  if (!query.trim()) return null;
  const url = searchUrl(query.trim());
  url.searchParams.set("addressdetails", "1");
  const body = await nominatimRequest(url, fetchImpl);
  return Array.isArray(body) ? placeFromResult(body[0]) : null;
}

export async function reverseGeocodePlace(
  point: GeocodeResult, fetchImpl: typeof fetch = fetch,
): Promise<GeocodedPlace | null> {
  if (!validCoordinates(point.latitude, point.longitude)) return null;
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("lat", String(point.latitude));
  url.searchParams.set("lon", String(point.longitude));
  url.searchParams.set("addressdetails", "1");
  const body = await nominatimRequest(url, fetchImpl);
  // Preserve the user's/code cell's exact point, not the reverse lookup's snapped building/road point.
  return placeFromResult(body, point);
}
