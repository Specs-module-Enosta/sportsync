import type { Db } from "../../db/client.js";
import { AppError } from "../../errors.js";
import { MIN_AUTH_SECRET_LENGTH, SESSION_MAX_AGE } from "./auth.constants.js";
import { hashPassword, passwordNeedsRehash, verifyPassword } from "./auth.password.js";
import { createAccount, findActiveAuthUserById, findAuthUserByEmail, upgradePasswordHash } from "./auth.repository.js";
import type { SignInInput, SignUpInput } from "./auth.schema.js";

export type SessionPayload = {
    userId: string;
    expiresAt: number;
};

export function requireAuthSecret(secret: string | undefined): string {
    if (!secret || secret.length < MIN_AUTH_SECRET_LENGTH) {
        throw new AppError(503, "Authentication is not configured");
    }
    return secret;
}

export function createSessionValue(userId: string): string {
    return `${userId}.${Date.now() + SESSION_MAX_AGE * 1000}`;
}

export function parseSessionValue(value: string): SessionPayload | null {
    const separator = value.lastIndexOf(".");
    if (separator <= 0) return null;

    const userId = value.slice(0, separator);
    const expiresAt = Number(value.slice(separator + 1));
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

    return { userId, expiresAt };
}

export async function getActiveAuthUser(db: Db, userId: string) {
    return findActiveAuthUserById(db, userId);
}

function toPublicUser<T extends { passwordHash: string }>(user: T) {
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
}

export async function signUpUser(db: Db, input: SignUpInput) {
    const passwordHash = await hashPassword(input.password);
    const user = await createAccount(db, {
        email: input.email,
        displayName: input.displayName,
        phone: input.phone,
        passwordHash,
        role: input.role,
    });
    return user ? toPublicUser(user) : null;
}

export async function signInUser(db: Db, input: SignInInput) {
    const user = await findAuthUserByEmail(db, input.email);
    if (!user || !["ACTIVE", "Active"].includes(user.status)) return null;
    if (!(await verifyPassword(input.password, user.passwordHash))) return null;

    if (passwordNeedsRehash(user.passwordHash)) {
        try {
            const passwordHash = await hashPassword(input.password);
            await upgradePasswordHash(db, user.id, user.passwordHash, passwordHash);
        } catch (error) {
            console.error("Password hash upgrade failed", error instanceof Error ? error.name : "UnknownError");
        }
    }

    return toPublicUser(user);
}
