import { compare } from "bcryptjs";

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!hash.startsWith("pbkdf2_sha256$")) return compare(password, hash);
  const [algorithm, iterationsText, saltHex, digestHex] = hash.split("$");
  const iterations = Number(iterationsText);
  if (algorithm !== "pbkdf2_sha256" || !Number.isInteger(iterations) ||
    iterations < 100_000 || iterations > 1_000_000 ||
    !saltHex || !digestHex || !/^(?:[a-f0-9]{2})+$/i.test(saltHex) ||
    !/^[a-f0-9]{64}$/i.test(digestHex)) return false;
  const salt = Uint8Array.from(saltHex.match(/.{2}/g)!, (part) => Number.parseInt(part, 16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password),
    "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256",
    salt, iterations }, key, 256);
  const actual = new Uint8Array(bits);
  const expected = Uint8Array.from(digestHex.match(/.{2}/g)!, (part) => Number.parseInt(part, 16));
  let difference = 0;
  for (let index = 0; index < actual.length; index++) difference |= actual[index] ^ expected[index];
  return difference === 0;
}
