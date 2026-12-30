import assert from "node:assert/strict";
import { test } from "node:test";
import { hash } from "bcryptjs";
import { signInUser } from "../dist/modules/system/auth/auth.service.js";
import {
  hashPassword,
  passwordNeedsRehash,
  verifyPassword,
} from "../dist/modules/system/auth/auth.password.js";

test("PBKDF2 hashes have unique salts and verify only the matching password", async () => {
  const firstHash = await hashPassword("correct horse battery staple");
  const secondHash = await hashPassword("correct horse battery staple");

  assert.match(firstHash, /^pbkdf2_sha256\$100000\$[a-f0-9]{32}\$[a-f0-9]{64}$/);
  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword("correct horse battery staple", firstHash), true);
  assert.equal(await verifyPassword("wrong password", firstHash), false);
  assert.equal(passwordNeedsRehash(firstHash), false);
});

test("legacy bcrypt hashes verify and are marked for upgrade", async () => {
  const legacyHash = await hash("legacy password", 4);

  assert.equal(await verifyPassword("legacy password", legacyHash), true);
  assert.equal(await verifyPassword("wrong password", legacyHash), false);
  assert.equal(passwordNeedsRehash(legacyHash), true);
  assert.equal(await verifyPassword("password", "pbkdf2_sha256$100000$invalid$bad"), false);
});

test("successful legacy sign-in conditionally upgrades the stored hash", async () => {
  const oldHash = await hash("legacy password", 4);
  const user = {
    id: "11111111-1111-4111-8111-111111111111",
    email: "legacy@example.test",
    status: "ACTIVE",
    role: "PLAYER",
    passwordHash: oldHash,
  };
  let update;
  const db = {
    select: () => ({ from: () => ({ where: async () => [user] }) }),
    update: () => ({
      set: (values) => {
        update = values;
        return { where: () => ({ returning: async () => [{ id: user.id }] }) };
      },
    }),
  };

  const signedIn = await signInUser(db, { email: user.email, password: "legacy password" });

  assert.equal(signedIn.id, user.id);
  assert.equal("passwordHash" in signedIn, false);
  assert.match(update.passwordHash, /^pbkdf2_sha256\$100000\$/);
  assert.ok(update.updatedAt instanceof Date);
});
