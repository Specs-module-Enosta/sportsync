import assert from "node:assert/strict";
import { test } from "node:test";
import { HTTPException } from "hono/http-exception";
import { deleteVenueImage, uploadVenueImage } from "../dist/modules/venue/courts/cloudinary.service.js";

const cloudinaryUrl = "cloudinary://test-key:test-secret@demo-cloud";

test("venue image upload validates supported image types and size", async () => {
  await assert.rejects(
    uploadVenueImage(cloudinaryUrl, new File(["x"], "venue.gif", { type: "image/gif" })),
    (error) => error instanceof HTTPException && error.status === 400,
  );
  await assert.rejects(
    uploadVenueImage(cloudinaryUrl, new File([new Uint8Array(5 * 1024 * 1024 + 1)], "venue.png", { type: "image/png" })),
    (error) => error instanceof HTTPException && error.status === 400,
  );
});

test("venue images upload with a signed Cloudinary request and return the hosted reference", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestForm;
  globalThis.fetch = async (url, init) => {
    requestUrl = String(url);
    requestForm = init.body;
    return Response.json({ secure_url: "https://res.cloudinary.com/demo/image/upload/venue.png", public_id: "sportsync/venues/venue-1" });
  };
  try {
    const result = await uploadVenueImage(cloudinaryUrl, new File(["image"], "venue.png", { type: "image/png" }));
    assert.equal(requestUrl, "https://api.cloudinary.com/v1_1/demo-cloud/image/upload");
    assert.equal(requestForm.get("api_key"), "test-key");
    assert.match(requestForm.get("signature"), /^[a-f0-9]{40}$/);
    assert.equal(result.imageUrl, "https://res.cloudinary.com/demo/image/upload/venue.png");
    assert.equal(result.imagePublicId, "sportsync/venues/venue-1");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("venue image deletion uses the signed destroy endpoint", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestForm;
  globalThis.fetch = async (url, init) => {
    requestUrl = String(url);
    requestForm = init.body;
    return Response.json({ result: "ok" });
  };
  try {
    await deleteVenueImage(cloudinaryUrl, "sportsync/venues/venue-1");
    assert.equal(requestUrl, "https://api.cloudinary.com/v1_1/demo-cloud/image/destroy");
    assert.equal(requestForm.get("public_id"), "sportsync/venues/venue-1");
    assert.match(requestForm.get("signature"), /^[a-f0-9]{40}$/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
