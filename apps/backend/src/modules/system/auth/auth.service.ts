import type { Db } from "../../../db/client.js";
import { AppError } from "../../../errors.js";
import { MIN_AUTH_SECRET_LENGTH, SESSION_MAX_AGE } from "./auth.constants.js";
import { hashPassword, passwordNeedsRehash, verifyPassword } from "./auth.password.js";
import {
    createAccount,
    findActiveAuthUserById,
    findAuthUserByEmail,
    findAuthUserByIdentifier,
    replacePassword,
    revokeAuthVersion,
    resetPasswordWithOtp,
    saveEmailOtpChallenge,
    upgradePasswordHash,
} from "./auth.repository.js";
import type { SignInInput, SignUpInput } from "./auth.schema.js";
import { generateOtp, hashEmailOtp, type OtpPurpose, sendOtpEmail } from "./auth.otp.js";
import type { AppEnv } from "../../../types.js";

export type SessionPayload = {
    userId: string;
    expiresAt: number;
    authVersion?: number;
};

const TOKEN_ISSUER = "sportsync";

type AccessTokenPayload = {
    iss: string;
    sub: string;
    ver: number;
    iat: number;
    exp: number;
    typ: "access";
};

function base64UrlEncode(value: Uint8Array): string {
    let binary = "";
    for (const byte of value) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function base64UrlDecode(value: string): Uint8Array {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function copyToArrayBuffer(value: Uint8Array): ArrayBuffer {
    const buffer = new ArrayBuffer(value.byteLength);
    new Uint8Array(buffer).set(value);
    return buffer;
}

async function jwtKey(secret: string, usage: KeyUsage[]): Promise<CryptoKey> {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
        { name: "HMAC", hash: "SHA-256" }, false, usage);
}

export async function createAccessToken(
    userId: string,
    authVersion: number,
    secret: string,
    now = Date.now(),
): Promise<string> {
    const header = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
    const payload: AccessTokenPayload = {
        iss: TOKEN_ISSUER,
        sub: userId,
        ver: authVersion,
        iat: Math.floor(now / 1000),
        exp: Math.floor((now + SESSION_MAX_AGE * 1000) / 1000),
        typ: "access",
    };
    const body = `${header}.${base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)))}`;
    const signature = await crypto.subtle.sign("HMAC", await jwtKey(secret, ["sign"]), new TextEncoder().encode(body));
    return `${body}.${base64UrlEncode(new Uint8Array(signature))}`;
}

export async function parseAccessToken(
    token: string,
    secret: string,
    now = Date.now(),
): Promise<SessionPayload | null> {
    try {
        const parts = token.split(".");
        if (parts.length !== 3) return null;
        const [encodedHeader, encodedPayload, encodedSignature] = parts;
        const header = JSON.parse(new TextDecoder().decode(base64UrlDecode(encodedHeader!))) as Record<string, unknown>;
        if (header.alg !== "HS256" || header.typ !== "JWT") return null;
        const valid = await crypto.subtle.verify(
            "HMAC",
            await jwtKey(secret, ["verify"]),
            copyToArrayBuffer(base64UrlDecode(encodedSignature!)),
            copyToArrayBuffer(new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`)),
        );
        if (!valid) return null;
        const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(encodedPayload!))) as Partial<AccessTokenPayload>;
        if (payload.iss !== TOKEN_ISSUER || payload.typ !== "access" ||
            typeof payload.sub !== "string" || !payload.sub ||
            !Number.isInteger(payload.ver) || payload.ver! < 0 ||
            !Number.isInteger(payload.iat) || payload.iat! > Math.floor(now / 1000) + 60 ||
            !Number.isInteger(payload.exp) || payload.exp! <= Math.floor(now / 1000) ||
            payload.exp! - payload.iat! > SESSION_MAX_AGE + 60) return null;
        return { userId: payload.sub, authVersion: payload.ver, expiresAt: payload.exp! * 1000 };
    } catch {
        return null;
    }
}

export function requireAuthSecret(secret: string | undefined): string {
    if (!secret || secret.length < MIN_AUTH_SECRET_LENGTH) {
        throw new AppError(503, "Authentication is not configured");
    }
    return secret;
}

export function createSessionValue(userId: string, authVersion = 0): string {
    return `${userId}.${authVersion}.${Date.now() + SESSION_MAX_AGE * 1000}`;
}

export function parseSessionValue(value: string): SessionPayload | null {
    const separator = value.lastIndexOf(".");
    if (separator <= 0) return null;

    const identity = value.slice(0, separator).split(".");
    const userId = identity[0]!;
    const authVersion = identity.length === 2 ? Number(identity[1]) : 0;
    if (identity.length > 2 || !Number.isInteger(authVersion) || authVersion < 0) return null;
    const expiresAt = Number(value.slice(separator + 1));
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

    return { userId, expiresAt, authVersion };
}

export async function getActiveAuthUser(db: Db, userId: string) {
    return findActiveAuthUserById(db, userId);
}

function toPublicUser<T extends { passwordHash: string }>(user: T) {
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
}

export async function signUpUser(db: Db, input: SignUpInput, secret: string) {
    const codeHash = await hashEmailOtp(input.email, "signup", input.verificationCode, secret);
    const user = await createAccount(db, {
        email: input.email,
        username: input.username,
        displayName: input.displayName,
        phone: input.phone,
        role: input.role,
    }, { codeHash, now: new Date(), hashPassword: () => hashPassword(input.password) });
    return user ? toPublicUser(user) : null;
}

export async function sendEmailOtp(
    db: Db,
    email: string,
    purpose: OtpPurpose,
    secret: string,
    env: AppEnv["Bindings"],
) {
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
        throw new AppError(503, "Dịch vụ gửi email chưa được cấu hình.");
    }
    if (purpose === "password_reset") {
        const user = await findAuthUserByEmail(db, email);
        if (!user || !["ACTIVE", "Active", "RESET_REQUIRED"].includes(user.status)) return;
    }
    const code = generateOtp();
    const now = new Date();
    const codeHash = await hashEmailOtp(email, purpose, code, secret);
    try {
        await saveEmailOtpChallenge(
            db, email, purpose, codeHash, now, new Date(now.getTime() + 10 * 60_000),
            () => sendOtpEmail(env, email, code, purpose),
        );
    } catch (error) {
        if (purpose === "password_reset" && error instanceof AppError) {
            // A cooldown or provider error must not disclose account existence.
            if (error.status === 429) return;
            if (error.status === 502) {
                console.error("Password reset email delivery failed");
                return;
            }
        }
        throw error;
    }
}

export async function resetPasswordByEmailOtp(
    db: Db,
    email: string,
    code: string,
    newPassword: string,
    secret: string,
) {
    const codeHash = await hashEmailOtp(email, "password_reset", code, secret);
    const reset = await resetPasswordWithOtp(db, email, codeHash, () => hashPassword(newPassword), new Date());
    if (!reset) throw new AppError(400, "Mã xác minh không đúng hoặc đã hết hạn.");
}

export async function revokeUserSession(db: Db, userId: string, authVersion: number | undefined) {
    if (authVersion === undefined) throw new AppError(401, "Authentication required");
    const revoked = await revokeAuthVersion(db, userId, authVersion);
    if (!revoked) throw new AppError(409, "Phiên đăng nhập đã hết hạn.");
}

export async function signInUser(db: Db, input: SignInInput) {
    const user = await findAuthUserByIdentifier(db, input.identifier ?? input.email!);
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

export async function changeUserPassword(db: Db, userId: string, currentPassword: string, newPassword: string) {
    const user = await findActiveAuthUserById(db, userId);
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
        throw new AppError(400, "Mật khẩu hiện tại không đúng.");
    }
    const passwordHash = await hashPassword(newPassword);
    if (!(await replacePassword(db, userId, user.passwordHash, passwordHash))) {
        throw new AppError(409, "Tài khoản đã thay đổi. Vui lòng đăng nhập lại.");
    }
}
