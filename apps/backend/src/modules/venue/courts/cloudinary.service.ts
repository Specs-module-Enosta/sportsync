import { HTTPException } from "hono/http-exception";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function cloudinaryCredentials(cloudinaryUrl?: string) {
  if (!cloudinaryUrl) throw new HTTPException(503, { message: "Venue image uploads are not configured" });
  const parsed = new URL(cloudinaryUrl);
  if (parsed.protocol !== "cloudinary:" || !parsed.username || !parsed.password || !parsed.hostname) {
    throw new HTTPException(503, { message: "Venue image uploads are not configured" });
  }
  try {
    return {
      cloudName: parsed.hostname,
      apiKey: decodeURIComponent(parsed.username),
      apiSecret: decodeURIComponent(parsed.password),
    };
  } catch {
    throw new HTTPException(503, { message: "Venue image uploads are not configured" });
  }
}

async function signature(parameters: Record<string, string>, apiSecret: string) {
  const canonical = Object.entries(parameters).sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`).join("&") + apiSecret;
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(canonical));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function uploadVenueImage(cloudinaryUrl: string | undefined, file: File) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type) || file.size < 1 || file.size > MAX_IMAGE_BYTES) {
    throw new HTTPException(400, { message: "Choose a JPEG, PNG, or WebP image under 5 MB" });
  }
  const { cloudName, apiKey, apiSecret } = cloudinaryCredentials(cloudinaryUrl);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const publicId = `sportsync/venues/${crypto.randomUUID()}`;
  const signed = { public_id: publicId, timestamp };
  const form = new FormData();
  form.set("file", new Blob([await file.arrayBuffer()], { type: file.type }), file.name);
  form.set("api_key", apiKey);
  form.set("timestamp", timestamp);
  form.set("public_id", publicId);
  form.set("signature", await signature(signed, apiSecret));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST", body: form,
  });
  if (!response.ok) {
    const result = await response.json().catch(() => undefined) as { error?: { message?: unknown } } | undefined;
    const providerMessage = typeof result?.error?.message === "string"
      ? result.error.message
      : "Cloudinary returned an unexpected response";
    console.error("Cloudinary venue image upload failed", {
      status: response.status,
      message: providerMessage,
    });
    throw new HTTPException(502, {
      message: `Cloudinary upload failed (${response.status}): ${providerMessage}`,
    });
  }
  const result = await response.json() as { secure_url?: unknown; public_id?: unknown };
  if (typeof result.secure_url !== "string" || typeof result.public_id !== "string") {
    throw new HTTPException(502, { message: "Cloudinary returned an invalid image result" });
  }
  return { imageUrl: result.secure_url, imagePublicId: result.public_id };
}

export async function deleteVenueImage(cloudinaryUrl: string | undefined, publicId: string) {
  const { cloudName, apiKey, apiSecret } = cloudinaryCredentials(cloudinaryUrl);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signed = { public_id: publicId, timestamp };
  const form = new FormData();
  form.set("public_id", publicId);
  form.set("api_key", apiKey);
  form.set("timestamp", timestamp);
  form.set("signature", await signature(signed, apiSecret));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
    method: "POST", body: form,
  });
  if (!response.ok) throw new HTTPException(502, { message: "Cloudinary could not remove the old venue image" });
}
