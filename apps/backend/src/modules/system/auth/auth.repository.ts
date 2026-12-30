import { and, eq, or, sql } from "drizzle-orm";
import type { Db } from "../../../db/client.js";
import { users, wallets } from "../../../db/schema/index.js";
import { createNotification } from "../notifications/notifications.service.js";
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
    return db.transaction(async (tx) => {
        const [user] = await tx.insert(users).values({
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
        if (!user) return user;
        // A new account always gets its personal wallet in the same transaction, so the
        // account and the wallet exist together or not at all.
        await tx.insert(wallets).values({ userId: user.id, walletType: "PERSONAL" })
            .onConflictDoNothing({ target: wallets.userId });
        await createNotification(tx, {
            userId: user.id,
            type: "ACCOUNT_REGISTERED",
            category: "ACCOUNT",
            title: "Tài khoản đã được tạo",
            body: "Chào mừng bạn đến với Sport Sync. Tài khoản của bạn đã sẵn sàng.",
            entityType: "USER",
            entityId: user.id,
            targetUrl: user.role === "VENUE_OWNER" ? "/doi-tac/tong-quan" : "/nguoi-choi/tong-quan",
            dedupeKey: `account:registered:${user.id}`,
        });
        return user;
    });
}
