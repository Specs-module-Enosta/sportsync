import { z } from "zod";
import { normalizePhone } from "./auth.phone.js";

export const passwordSchema = z.string().min(8).refine(
    (password) => new TextEncoder().encode(password).length <= 72,
    "Password must be at most 72 bytes",
);

export const signUpSchema = z.object({
    username: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{2,29}$/),
    email: z.string().trim().pipe(z.email().max(255)).transform((email) => email.toLowerCase()),
    verificationCode: z.string().regex(/^\d{6}$/),
    displayName: z.string().trim().max(80).optional(),
    phone: z.string().trim().max(24).transform(normalizePhone).pipe(z.string().regex(/^0[35789]\d{8}$/, "Invalid Vietnamese mobile number")),
    password: passwordSchema,
    role: z.enum(["PLAYER", "VENUE_OWNER"]).default("PLAYER"),
});

export const signInSchema = z.object({
    identifier: z.string().trim().min(1).max(255).optional(),
    email: z.string().trim().pipe(z.email().max(255)).optional(),
    password: z.string().min(1),
}).refine((input) => Boolean(input.identifier || input.email), "Login identifier is required");

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1),
    newPassword: passwordSchema,
}).refine((input) => input.currentPassword !== input.newPassword, "New password must be different");

export const emailOtpSchema = z.object({
    email: z.string().trim().pipe(z.email().max(255)).transform((email) => email.toLowerCase()),
});

export const resetPasswordSchema = emailOtpSchema.extend({
    code: z.string().regex(/^\d{6}$/),
    newPassword: passwordSchema,
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
