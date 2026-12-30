import { and, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import type { Db, Tx } from "../../db/client.js";
import { authOtpChallenges, users } from "../../db/schema/index.js";
import { AppError } from "../../errors.js";
import type { SignUpInput } from "./auth.schema.js";
import { constantTimeEqual, type OtpPurpose } from "./auth.otp.js";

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

export async function saveEmailOtpChallenge(
    db: Db,
    email: string,
    purpose: OtpPurpose,
    codeHash: string,
    now: Date,
    expiresAt: Date,
    deliver: () => Promise<void>,
): Promise<void> {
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
        // Roll back the replacement if delivery fails so the previous code stays usable.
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
