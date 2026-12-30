import { HTTPException } from "hono/http-exception";

export type PayosConfig = {
  clientId?: string;
  apiKey?: string;
  checksumKey?: string;
  apiUrl?: string;
  returnUrl?: string;
  cancelUrl?: string;
};

function configured(config: PayosConfig) {
  if (!config.clientId || !config.apiKey || !config.checksumKey ||
      !config.apiUrl || !config.returnUrl || !config.cancelUrl) {
    throw new HTTPException(503, { message: "Payment provider is not configured" });
  }
  let api: URL;
  try { api = new URL(config.apiUrl); }
  catch { throw new HTTPException(503, { message: "Payment provider URL is invalid" }); }
  if (api.protocol !== "https:" && api.hostname !== "localhost") {
    throw new HTTPException(503, { message: "Payment provider URL is invalid" });
  }
  return { ...config, clientId: config.clientId, apiKey: config.apiKey,
    checksumKey: config.checksumKey, apiUrl: config.apiUrl,
    returnUrl: config.returnUrl, cancelUrl: config.cancelUrl };
}

async function digest(key: string, message: string) {
  const secret = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const bytes = await crypto.subtle.sign("HMAC", secret, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function verifyWebhook(
  checksumKey: string | undefined,
  data: Record<string, unknown>,
  signature: string,
) {
  if (!checksumKey) throw new HTTPException(503, { message: "Payment provider is not configured" });
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const serialized = Object.keys(data).sort().map((key) => {
    const value = data[key];
    return `${key}=${value == null ? "" : Array.isArray(value) ? JSON.stringify(value) : String(value)}`;
  }).join("&");
  const expected = await digest(checksumKey, serialized);
  const left = new TextEncoder().encode(expected);
  const right = new TextEncoder().encode(signature.toLowerCase());
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}

export async function createPaymentLink(
  config: PayosConfig,
  orderCode: number,
  amount: number,
  expiresAt: Date,
) {
  const valid = configured(config);
  const description = `SS${orderCode % 10_000_000}`;
  const payload = {
    orderCode, amount, description, cancelUrl: valid.cancelUrl,
    returnUrl: valid.returnUrl, expiredAt: Math.floor(expiresAt.getTime() / 1000),
  };
  const signature = await digest(
    valid.checksumKey,
    `amount=${amount}&cancelUrl=${payload.cancelUrl}&description=${description}&orderCode=${orderCode}&returnUrl=${payload.returnUrl}`,
  );
  let response: Response;
  try {
    response = await fetch(new URL("/v2/payment-requests", valid.apiUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-client-id": valid.clientId, "x-api-key": valid.apiKey },
      body: JSON.stringify({ ...payload, signature }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new HTTPException(502, { message: "Payment provider unavailable" });
  }
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok || !result || typeof result !== "object" ||
      !("code" in result) || result.code !== "00" || !("data" in result) ||
      !result.data || typeof result.data !== "object") {
    throw new HTTPException(502, { message: "Payment provider rejected the request" });
  }
  const data = result.data as Record<string, unknown>;
  let checkoutProtocol: string | undefined;
  try { checkoutProtocol = new URL(String(data.checkoutUrl)).protocol; } catch { /* invalid provider response */ }
  if (data.amount !== amount || data.orderCode !== orderCode ||
      typeof data.checkoutUrl !== "string" || typeof data.qrCode !== "string" ||
      checkoutProtocol !== "https:") {
    throw new HTTPException(502, { message: "Payment provider returned invalid data" });
  }
  return { checkoutUrl: data.checkoutUrl, qrCode: data.qrCode };
}

export type PayosPaymentStatus =
  | { paid: false; status: string; orderCode: number }
  | {
    paid: true; status: "PAID"; orderCode: number; amount: number; amountPaid: number;
    paymentLinkId: string; reference: string;
  };

export async function getPaymentRequest(
  config: PayosConfig,
  orderCode: number,
): Promise<PayosPaymentStatus> {
  const valid = configured(config);
  let response: Response;
  try {
    response = await fetch(new URL(`/v2/payment-requests/${orderCode}`, valid.apiUrl), {
      method: "GET",
      headers: { "x-client-id": valid.clientId, "x-api-key": valid.apiKey },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new HTTPException(502, { message: "Payment provider unavailable" });
  }
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok || !result || typeof result !== "object" ||
      !("code" in result) || result.code !== "00" || !("data" in result) ||
      !result.data || typeof result.data !== "object") {
    throw new HTTPException(502, { message: "Payment provider rejected the request" });
  }
  const data = result.data as Record<string, unknown>;
  if (typeof data.status !== "string" || data.orderCode !== orderCode) {
    throw new HTTPException(502, { message: "Payment provider returned invalid data" });
  }
  if (data.status !== "PAID") {
    return { paid: false, status: data.status, orderCode };
  }
  const transactions = Array.isArray(data.transactions) ? data.transactions : [];
  const transaction = transactions.find((item): item is Record<string, unknown> =>
    Boolean(item) && typeof item === "object" &&
    typeof (item as Record<string, unknown>).reference === "string" &&
    String((item as Record<string, unknown>).reference).length > 0);
  if (typeof data.id !== "string" || data.id.length === 0 ||
      typeof data.amount !== "number" || !Number.isSafeInteger(data.amount) ||
      typeof data.amountPaid !== "number" || !Number.isSafeInteger(data.amountPaid) ||
      !transaction || typeof transaction.reference !== "string") {
    throw new HTTPException(502, { message: "Payment provider returned invalid data" });
  }
  return {
    paid: true, status: "PAID", orderCode, amount: data.amount, amountPaid: data.amountPaid,
    paymentLinkId: data.id, reference: transaction.reference,
  };
}
