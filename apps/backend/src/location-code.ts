import { validCoordinates, type GeocodeResult } from "./geocoding.js";

// Open Location Code (Plus Codes) pair/grid format:
// https://github.com/google/open-location-code/blob/main/Documentation/Specification/specification.md
const ALPHABET = "23456789CFGHJMPQRVWX";
const PAIR_RESOLUTIONS = [20, 1, 0.05, 0.0025, 0.000125];

export function parseLocationCode(query: string): { code: string; locality: string; missing: number } | null {
  const match = /^([23456789CFGHJMPQRVWX]{2,8})\+([23456789CFGHJMPQRVWX]{2,7})(?:[\s,]+(.+))?$/i.exec(query.trim());
  if (!match || match[1]!.length % 2 !== 0) return null;
  return { code: `${match[1]}+${match[2]}`.toUpperCase(), locality: match[3]?.trim() ?? "",
    missing: 8 - match[1]!.length };
}

function referencePrefix(reference: GeocodeResult): string {
  let latitude = Math.min(reference.latitude, 90 - 0.000001) + 90;
  let longitude = reference.longitude + 180;
  let result = "";
  for (const resolution of PAIR_RESOLUTIONS) {
    const latDigit = Math.min(19, Math.floor(latitude / resolution));
    const lngDigit = Math.min(19, Math.floor(longitude / resolution));
    result += ALPHABET[latDigit]! + ALPHABET[lngDigit]!;
    latitude -= latDigit * resolution;
    longitude -= lngDigit * resolution;
  }
  return result;
}

export function decodeLocationCode(code: string, reference?: GeocodeResult): GeocodeResult | null {
  const parsed = parseLocationCode(code);
  if (!parsed || parsed.locality || (parsed.missing && !reference)) return null;
  if (reference && !validCoordinates(reference.latitude, reference.longitude)) return null;
  const full = (parsed.missing ? referencePrefix(reference!).slice(0, parsed.missing) : "") +
    parsed.code.replace("+", "");
  if (ALPHABET.indexOf(full[0]!) >= 9 || ALPHABET.indexOf(full[1]!) >= 18) return null;
  let latitude = -90;
  let longitude = -180;
  let latResolution = 20;
  let lngResolution = 20;
  for (let pair = 0; pair < 5; pair++) {
    latResolution = lngResolution = PAIR_RESOLUTIONS[pair]!;
    latitude += ALPHABET.indexOf(full[pair * 2]!) * latResolution;
    longitude += ALPHABET.indexOf(full[pair * 2 + 1]!) * lngResolution;
  }
  for (const character of full.slice(10)) {
    const digit = ALPHABET.indexOf(character);
    latResolution /= 5;
    lngResolution /= 4;
    latitude += Math.floor(digit / 4) * latResolution;
    longitude += (digit % 4) * lngResolution;
  }
  latitude += latResolution / 2;
  longitude += lngResolution / 2;
  if (parsed.missing) {
    const resolution = 20 ** (2 - parsed.missing / 2);
    if (latitude - reference!.latitude > resolution / 2 && latitude - resolution >= -90) latitude -= resolution;
    else if (reference!.latitude - latitude > resolution / 2 && latitude + resolution <= 90) latitude += resolution;
    if (longitude - reference!.longitude > resolution / 2) longitude -= resolution;
    else if (reference!.longitude - longitude > resolution / 2) longitude += resolution;
    longitude = ((longitude + 180) % 360 + 360) % 360 - 180;
  }
  return validCoordinates(latitude, longitude);
}
