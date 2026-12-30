import { HTTPException } from "hono/http-exception";
import { geocodeAddress, geocodePlace, reverseGeocodePlace } from "../../../geocoding.js";
import { decodeLocationCode, parseLocationCode } from "../../../location-code.js";

export type ResolveVenueLocationInput = { query: string } | { latitude: number; longitude: number };

export async function resolveVenueLocation(input: ResolveVenueLocationInput, fetchImpl: typeof fetch = fetch) {
  if (!("query" in input)) {
    const place = await reverseGeocodePlace(input, fetchImpl);
    if (place) return place;
  } else {
    const parsed = parseLocationCode(input.query);
    if (parsed) {
      if (parsed.missing && !parsed.locality) {
        throw new HTTPException(422, { message: "Plus Code rút gọn cần kèm khu vực/thành phố, ví dụ: 3658+HF Hải Châu, Đà Nẵng, Việt Nam." });
      }
      const reference = parsed.missing ? await geocodeAddress(parsed.locality, fetchImpl) : undefined;
      const point = reference === null ? null : decodeLocationCode(parsed.code, reference);
      if (point) {
        const place = await reverseGeocodePlace(point, fetchImpl);
        if (place) return { ...place, address: input.query.trim() };
      }
    } else {
      const place = await geocodePlace(input.query, fetchImpl);
      if (place) return place;
    }
  }
  throw new HTTPException(422, { message: "Không xác định được địa điểm tại Việt Nam. Hãy nhập địa chỉ đầy đủ hoặc Plus Code kèm khu vực, hoặc chọn lại điểm trên bản đồ." });
}
