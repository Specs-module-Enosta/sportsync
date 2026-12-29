import { and, eq, or, sql } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { users } from "../../db/schema/index.js";
import type { SignUpInput } from "./auth.schema.js";
import { normalizePhone } from "./auth.phone.js";

export type CreateAccountInput = {
    email?: string;
    username: string;
    displayName?: string;
    phone?: string;
    role: SignUpInput["role"];
    passwordHash: string;
};

export async function findAuthUserByEmail(db: Db, email: string) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
}

export async function findAuthUserByIdentifier(db: Db, identifier: string) {
    const value = identifier.trim().toLowerCase();
    const [user] = await db.select().from(users).where(or(
        eq(users.username, value),
        eq(users.email, value),
        eq(users.phone, normalizePhone(value)),
    ));
    return user;
}

export async function replacePassword(db: Db, id: string, oldHash: string, passwordHash: string) {
    const [user] = await db.update(users).set({
        passwordHash, authVersion: sql`${users.authVersion} + 1`, updatedAt: new Date(),
    }).where(and(eq(users.id, id), eq(users.passwordHash, oldHash))).returning({ id: users.id });
    return user;
}

export async function findActiveAuthUserById(db: Db, id: string) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user?.status === "ACTIVE" || user?.status === "Active" ? user : undefined;
}

export async function createAccount(db: Db, data: CreateAccountInput) {
    const [user] = await db.insert(users).values({
        id: crypto.randomUUID(),
        email: data.email,
        username: data.username,
        ...(data.displayName ? { displayName: data.displayName } : {}),
        ...(data.phone ? { phone: data.phone } : {}),
        passwordHash: data.passwordHash,
        role: data.role,
        status: "ACTIVE",
        createdAt: new Date(),
    }).onConflictDoNothing().returning();
    return user;
}
