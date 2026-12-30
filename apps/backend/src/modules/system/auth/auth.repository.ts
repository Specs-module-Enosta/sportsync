import { and, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import type { Db, Tx } from "../../../db/client.js";
import { authOtpChallenges, users, wallets } from "../../../db/schema/index.js";
import { AppError } from "../../../errors.js";
import { createNotification } from "../notifications/notifications.service.js";
import type { SignUpInput } from "./auth.schema.js";
import { normalizePhone } from "./auth.phone.js";
import { constantTimeEqual, type OtpPurpose } from "./auth.otp.js";

export type CreateAccountInput = {
    email?: string;
    username: string;
    displayName?: string;
    phone?: string;
    role: SignUpInput["role"];
    passwordHash?: string;
};

export async function findAuthUserByEmail(db: Db, email: string) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
}

export async function revokeAuthVersion(db: Db, id: string, authVersion: number) {
    const [user] = await db.update(users).set({
        authVersion: sql`${users.authVersion} + 1`,
        updatedAt: new Date(),
    }).where(and(eq(users.id, id), eq(users.authVersion, authVersion))).returning({ id: users.id });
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

export async function saveEmailOtpChallenge(
    db: Db,
    email: string,
    purpose: OtpPurpose,
    codeHash: string,
    now: Date,
    expiresAt: Date,
    deliver: () => Promise<void>,
) {
    await db.transaction(async (tx) => {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${email}), hashtext(${purpose}))`);
        const [existing] = await tx.select().from(authOtpChallenges).where(and(
            eq(authOtpChallenges.email, email),
            eq(authOtpChallenges.purpose, purpose),
        )).limit(1);
        if (existing && now.getTime() - existing.lastSentAt.getTime() < 60_000) {
            throw new AppError(429, "Vui lòng đợi một phút trước khi yêu cầu mã mới.");
        }

        await tx.insert(authOtpChallenges).values({
            email,
            purpose,
            codeHash,
            attempts: 0,
            expiresAt,
            lastSentAt: now,
            consumedAt: null,
        }).onConflictDoUpdate({
            target: [authOtpChallenges.email, authOtpChallenges.purpose],
            set: { codeHash, attempts: 0, expiresAt, lastSentAt: now, consumedAt: null },
        });
        // Roll back a replacement when delivery fails, retaining the prior valid code.
        await deliver();
    });
}

export async function consumeEmailOtp(
    tx: Tx,
    email: string,
    purpose: OtpPurpose,
    codeHash: string,
    now: Date,
): Promise<boolean> {
    const [challenge] = await tx.update(authOtpChallenges).set({
        attempts: sql`${authOtpChallenges.attempts} + 1`,
    }).where(and(
        eq(authOtpChallenges.email, email),
        eq(authOtpChallenges.purpose, purpose),
        gt(authOtpChallenges.expiresAt, now),
        isNull(authOtpChallenges.consumedAt),
        lt(authOtpChallenges.attempts, 5),
    )).returning({ id: authOtpChallenges.id, codeHash: authOtpChallenges.codeHash });
    if (!challenge || !constantTimeEqual(challenge.codeHash, codeHash)) return false;

    const [consumed] = await tx.update(authOtpChallenges).set({ consumedAt: now })
        .where(and(eq(authOtpChallenges.id, challenge.id), isNull(authOtpChallenges.consumedAt)))
        .returning({ id: authOtpChallenges.id });
    return Boolean(consumed);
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

export async function createAccount(
    db: Db,
    data: CreateAccountInput,
    verification?: { codeHash: string; now: Date; hashPassword: () => Promise<string> },
) {
    const result = await db.transaction(async (tx) => {
        if (verification && !(await consumeEmailOtp(
            tx, data.email!, "signup", verification.codeHash, verification.now,
        ))) {
            return { invalidOtp: true as const, user: undefined };
        }
        const passwordHash = verification ? await verification.hashPassword() : data.passwordHash;
        if (!passwordHash) throw new AppError(500, "Password hash is required");
        const [user] = await tx.insert(users).values({
            id: crypto.randomUUID(),
            email: data.email,
            username: data.username,
            ...(data.displayName ? { displayName: data.displayName } : {}),
            ...(data.phone ? { phone: data.phone } : {}),
            passwordHash,
            role: data.role,
            status: "ACTIVE",
            createdAt: new Date(),
        }).onConflictDoNothing().returning();
        if (!user) return { invalidOtp: false as const, user };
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
        return { invalidOtp: false as const, user };
    });
    if (result.invalidOtp) throw new AppError(400, "Mã xác minh không đúng hoặc đã hết hạn.");
    return result.user;
}

export async function resetPasswordWithOtp(
    db: Db,
    email: string,
    codeHash: string,
    hashPassword: () => Promise<string>,
    now: Date,
): Promise<boolean> {
    return db.transaction(async (tx) => {
        if (!(await consumeEmailOtp(tx, email, "password_reset", codeHash, now))) return false;
        const [user] = await tx.select({ id: users.id }).from(users).where(and(
            eq(users.email, email),
            or(eq(users.status, "ACTIVE"), eq(users.status, "Active"), eq(users.status, "RESET_REQUIRED")),
        )).limit(1);
        if (!user) return false;

        const passwordHash = await hashPassword();
        const [updated] = await tx.update(users).set({
            passwordHash,
            status: "ACTIVE",
            authVersion: sql`${users.authVersion} + 1`,
            updatedAt: now,
        }).where(eq(users.id, user.id)).returning({ id: users.id });
        return Boolean(updated);
    });
}
