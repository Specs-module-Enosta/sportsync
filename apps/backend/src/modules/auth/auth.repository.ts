import { eq } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { users, wallets } from "../../db/schema/index.js";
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

export async function findActiveAuthUserById(db: Db, id: string) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user?.status === "ACTIVE" || user?.status === "Active" ? user : undefined;
}

// A new account always gets its personal wallet in the same transaction, so the
// account and the wallet exist together or not at all.
export async function createAccount(db: Db, data: CreateAccountInput) {
    return db.transaction(async (tx) => {
        const [user] = await tx.insert(users).values({
            id: crypto.randomUUID(),
            email: data.email,
            ...(data.displayName ? { displayName: data.displayName } : {}),
            ...(data.phone ? { phone: data.phone } : {}),
            passwordHash: data.passwordHash,
            role: data.role,
            status: "ACTIVE",
            createdAt: new Date(),
        }).onConflictDoNothing().returning();
        if (!user) return undefined;

        await tx.insert(wallets).values({ userId: user.id, walletType: "PERSONAL" })
            .onConflictDoNothing({ target: wallets.userId });

        return user;
    });
}
