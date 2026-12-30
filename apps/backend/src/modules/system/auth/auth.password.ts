import { PBKDF2_ITERATIONS } from "./auth.constants.js";

const MIN_PBKDF2_ITERATIONS = 100_000;
const MAX_PBKDF2_ITERATIONS = 1_000_000;
const SALT_BYTES = 16;

function toHex(bytes: Uint8Array): string {
  let value = "";
  for (const byte of bytes) value += byte.toString(16).padStart(2, "0");
  return value;
}

function fromHex(value: string): Uint8Array<ArrayBuffer> {
  const parts = value.match(/.{2}/g)!;
  const bytes = new Uint8Array(parts.length);
  parts.forEach((part, index) => {
    bytes[index] = Number.parseInt(part, 16);
  });
  return bytes;
}

async function derivePassword(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password),
    "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256",
    salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const digest = await derivePassword(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(digest)}`;
}

export function passwordNeedsRehash(hash: string): boolean {
  if (!hash.startsWith("pbkdf2_sha256$")) return true;
  const iterations = Number(hash.split("$")[1]);
  return !Number.isInteger(iterations) || iterations < PBKDF2_ITERATIONS;
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!hash.startsWith("pbkdf2_sha256$")) {
    const { compare } = await import("bcryptjs");
    return compare(password, hash);
  }
  const [algorithm, iterationsText, saltHex, digestHex] = hash.split("$");
  const iterations = Number(iterationsText);
  if (algorithm !== "pbkdf2_sha256" || !Number.isInteger(iterations) ||
    iterations < MIN_PBKDF2_ITERATIONS || iterations > MAX_PBKDF2_ITERATIONS ||
    !saltHex || !digestHex || !/^(?:[a-f0-9]{2})+$/i.test(saltHex) ||
    !/^[a-f0-9]{64}$/i.test(digestHex)) return false;
  const actual = await derivePassword(password, fromHex(saltHex), iterations);
  const expected = fromHex(digestHex);
  let difference = 0;
  for (let index = 0; index < actual.length; index++) difference |= actual[index] ^ expected[index];
  return difference === 0;
}
