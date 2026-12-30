import { hash } from "bcryptjs";
import type { Db } from "../../db/client.js";
import { AppError } from "../../errors.js";
import { BCRYPT_COST, MIN_AUTH_SECRET_LENGTH, SESSION_MAX_AGE } from "./auth.constants.js";
import { generateOtp, hashEmailOtp, sendOtpEmail } from "./auth.otp.js";
import { verifyPassword } from "./auth.password.js";
import {
    createAccount,
    findActiveAuthUserById,
    findAuthUserByEmail,
    resetPasswordWithOtp,
    saveEmailOtpChallenge,
} from "./auth.repository.js";
import type { AppEnv } from "../../types.js";
import type { ResetPasswordInput, SignInInput, SignUpInput } from "./auth.schema.js";

export type SessionPayload = {
    userId: string;
    authVersion: number;
    expiresAt: number;
};

export function requireAuthSecret(secret: string | undefined): string {
    if (!secret || secret.length < MIN_AUTH_SECRET_LENGTH) {
        throw new AppError(503, "Authentication is not configured");
    }
    return secret;
}

export function createSessionValue(userId: string, authVersion = 0, now = Date.now()): string {
    return `${userId}.${authVersion}.${now + SESSION_MAX_AGE * 1000}`;
}

export function parseSessionValue(value: string): SessionPayload | null {
    const parts = value.split(".");
    if (parts.length !== 2 && parts.length !== 3) return null;

    const userId = parts[0];
    const authVersion = parts.length === 2 ? 0 : Number(parts[1]);
    const expiresAt = Number(parts[parts.length - 1]);
    if (!userId || !Number.isInteger(authVersion) || authVersion < 0) return null;
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

    return { userId, authVersion, expiresAt };
}

export async function getActiveAuthUser(db: Db, userId: string) {
    return findActiveAuthUserById(db, userId);
}

function toPublicUser<T extends { passwordHash: string; authVersion: number }>(user: T) {
    const { passwordHash: _passwordHash, authVersion: _authVersion, ...safeUser } = user;
    return safeUser;
}

export async function signUpUser(db: Db, input: SignUpInput) {
    const passwordHash = await hash(input.password, BCRYPT_COST);
    const user = await createAccount(db, {
        email: input.email,
        displayName: input.displayName,
        phone: input.phone,
        passwordHash,
        role: input.role,
    });
    return user ? { user: toPublicUser(user), authVersion: user.authVersion } : null;
}

export async function signInUser(db: Db, input: SignInInput) {
    const user = await findAuthUserByEmail(db, input.email);
    if (!user || !["ACTIVE", "Active"].includes(user.status)) return null;
    if (!(await verifyPassword(input.password, user.passwordHash))) return null;

    return { user: toPublicUser(user), authVersion: user.authVersion };
}

export async function sendPasswordResetOtp(
    db: Db,
    email: string,
    secret: string,
    env: AppEnv["Bindings"],
): Promise<void> {
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
        throw new AppError(503, "Dịch vụ gửi email chưa được cấu hình.");
    }

    const user = await findAuthUserByEmail(db, email);
    if (!user || !["ACTIVE", "Active", "RESET_REQUIRED"].includes(user.status)) return;

    const code = generateOtp();
    const now = new Date();
    const codeHash = await hashEmailOtp(email, "password_reset", code, secret);
    try {
        await saveEmailOtpChallenge(
            db,
            email,
            "password_reset",
            codeHash,
            now,
            new Date(now.getTime() + 10 * 60_000),
            () => sendOtpEmail(env, email, code),
        );
    } catch (error) {
        // Cooldowns and mail delivery errors must not disclose whether an account exists.
        if (error instanceof AppError && error.status === 429) return;
        if (error instanceof AppError && error.status === 502) {
            console.error("Password reset email delivery failed");
            return;
        }
        throw error;
    }
}

export async function resetPasswordByOtp(
    db: Db,
    input: ResetPasswordInput,
    secret: string,
): Promise<void> {
    const codeHash = await hashEmailOtp(input.email, "password_reset", input.code, secret);
    const reset = await resetPasswordWithOtp(
        db,
        input.email,
        codeHash,
        () => hash(input.newPassword, BCRYPT_COST),
        new Date(),
    );
    if (!reset) {
        throw new AppError(400, "Mã xác minh không đúng hoặc đã hết hạn.");
    }
}
