import { and, eq } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { users } from "../../db/schema/index.js";
import type { SignUpInput } from "./auth.schema.js";

export type CreateAccountInput = {
    email: string;
    displayName?: string;
    phone?: string;
    role: SignUpInput["role"];
    passwordHash: string;
};

export async function findAuthUserByEmail(db: Db, email: string) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
}

export async function upgradePasswordHash(db: Db, id: string, oldHash: string, passwordHash: string) {
    const [user] = await db.update(users).set({ passwordHash, updatedAt: new Date() })
        .where(and(eq(users.id, id), eq(users.passwordHash, oldHash))).returning({ id: users.id });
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
        ...(data.displayName ? { displayName: data.displayName } : {}),
        ...(data.phone ? { phone: data.phone } : {}),
        passwordHash: data.passwordHash,
        role: data.role,
        status: "ACTIVE",
        createdAt: new Date(),
    }).onConflictDoNothing().returning();
    return user;
}
