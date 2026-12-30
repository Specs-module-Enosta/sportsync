import assert from "node:assert/strict";
import { test } from "node:test";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import { decodeLocationCode, parseLocationCode } from "../dist/location-code.js";
import { resolveVenueLocation } from "../dist/modules/venue/courts/venue-location.service.js";
import { resolveVenueLocationSchema } from "../dist/modules/venue/courts/courts.schema.js";

test("Open Location Code decoding follows the spec and supports short codes with locality", () => {
  const full = decodeLocationCode("8FVC9G8F+6W");
  assert.ok(full);
  assert.ok(Math.abs(full.latitude - 47.3655625) < 1e-7);
  assert.ok(Math.abs(full.longitude - 8.5248125) < 1e-7);

  const short = parseLocationCode("3658+HF Hải Châu, Đà Nẵng, Việt Nam");
  assert.deepEqual(short, { code: "3658+HF", locality: "Hải Châu, Đà Nẵng, Việt Nam", missing: 4 });
  const point = decodeLocationCode(short.code, { latitude: 16.0544, longitude: 108.2022 });
  assert.ok(point);
  assert.ok(Math.abs(point.latitude - 16.0589375) < 1e-7);
  assert.ok(Math.abs(point.longitude - 108.2161875) < 1e-7);
  assert.equal(decodeLocationCode("3658+HF"), null);
  assert.equal(decodeLocationCode("bad"), null);
});

test("resolveVenueLocation resolves a short Plus Code with its locality and preserves the coded point", async () => {
  const calls = [];
  const responses = [
    [{ lat: "16.0544", lon: "108.2022" }],
    {
      lat: "16.0500", lon: "108.2100", display_name: "phường Hải Châu, Đà Nẵng, Việt Nam",
      address: { country_code: "vn", city: "Đà Nẵng", suburb: "Hải Châu" },
    },
  ];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    return { ok: true, json: async () => responses.shift() };
  };
  const place = await resolveVenueLocation({ query: "3658+HF Hải Châu, Đà Nẵng, Việt Nam" }, fetchImpl);
  assert.equal(place.address, "3658+HF Hải Châu, Đà Nẵng, Việt Nam");
  assert.equal(place.areaName, "Hải Châu");
  assert.equal(place.city, "Đà Nẵng");
  assert.ok(Math.abs(place.latitude - 16.0589375) < 1e-7);
  assert.ok(Math.abs(place.longitude - 108.2161875) < 1e-7);
  assert.equal(calls.length, 2);
  assert.match(calls[0], /nominatim\.openstreetmap\.org\/search\?/);
  assert.match(calls[1], /nominatim\.openstreetmap\.org\/reverse\?lat=16\.0589375/);
});

test("resolveVenueLocation resolves plain addresses, map coordinates and rejects unknown places", async () => {
  const addressPlace = {
    lat: "16.06", lon: "108.22", display_name: "1 Bạch Đằng, Hải Châu, Đà Nẵng, Việt Nam",
    address: { country_code: "vn", city: "Đà Nẵng", city_district: "Hải Châu" },
  };
  let searchCalls = 0;
  const addressFetch = async (url) => {
    searchCalls += 1;
    assert.match(String(url), /q=1\+/);
    return { ok: true, json: async () => [addressPlace] };
  };
  const resolved = await resolveVenueLocation({ query: "1 Bạch Đằng, Đà Nẵng" }, addressFetch);
  assert.equal(searchCalls, 1);
  assert.equal(resolved.address, "1 Bạch Đằng, Hải Châu, Đà Nẵng, Việt Nam");
  assert.equal(resolved.areaName, "Hải Châu");
  assert.equal(resolved.city, "Đà Nẵng");

  const reverseFetch = async (url) => {
    assert.match(String(url), /\/reverse\?/);
    return {
      ok: true,
      json: async () => ({
        lat: "16.0601", lon: "108.2201", display_name: "1 Bạch Đằng, Hải Châu, Đà Nẵng, Việt Nam",
        address: { country_code: "vn", city: "Đà Nẵng", city_district: "Hải Châu" },
      }),
    };
  };
  const picked = await resolveVenueLocation({ latitude: 16.06, longitude: 108.22 }, reverseFetch);
  assert.deepEqual(picked, {
    latitude: 16.06, longitude: 108.22, address: "1 Bạch Đằng, Hải Châu, Đà Nẵng, Việt Nam",
    areaName: "Hải Châu", city: "Đà Nẵng",
  });

  const foreignFetch = async () => ({
    ok: true,
    json: async () => [{ ...addressPlace, address: { country_code: "us", city: "New York", city_district: "Manhattan" } }],
  });
  await assert.rejects(resolveVenueLocation({ query: "1 Main St, New York" }, foreignFetch), { status: 422 });
  await assert.rejects(resolveVenueLocation({ query: "3658+HF" }, async () => null), { status: 422 });
  assert.equal(resolveVenueLocationSchema.safeParse({ query: "3658+HF Hải Châu" }).success, true);
  assert.equal(resolveVenueLocationSchema.safeParse({ query: "ab" }).success, false);
  assert.equal(resolveVenueLocationSchema.safeParse({ latitude: 16.06, longitude: 108.22, query: "extra" }).success, false);
});

test("venue location resolution is registered and requires authentication in Node and Worker", async () => {
  const init = {
    method: "POST",
    headers: { Origin: "https://sportsync.test", "Content-Type": "application/json" },
    body: JSON.stringify({ query: "3658+HF Hải Châu, Đà Nẵng, Việt Nam" }),
  };
  for (const handler of [app, worker]) {
    const response = await handler.fetch(new Request("https://sportsync.test/courts/location/resolve", init), {
      AUTH_SECRET: "a".repeat(32),
    });
    assert.equal(response.status, 401);
  }
});
