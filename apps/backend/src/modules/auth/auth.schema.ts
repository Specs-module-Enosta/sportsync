import { z } from "zod";

const passwordSchema = z.string().min(8).refine(
    (password) => new TextEncoder().encode(password).length <= 72,
    "Password must be at most 72 bytes",
);

export const signUpSchema = z.object({
    email: z.string().trim().pipe(z.email().max(255)).transform((email) => email.toLowerCase()),
    displayName: z.string().trim().max(80).optional(),
    phone: z.string().trim().regex(/^[0-9+\s()-]{8,20}$/, "Invalid phone number").transform((p) => p.replace(/\s+/g, "")).optional(),
    password: passwordSchema,
    role: z.enum(["PLAYER", "VENUE_OWNER"]).default("PLAYER"),
});

export const signInSchema = z.object({
    email: z.email().max(255).transform((email) => email.trim().toLowerCase()),
    password: z.string().min(1),
});

export const emailOtpSchema = z.object({
    email: z.string().trim().pipe(z.email().max(255)).transform((email) => email.toLowerCase()),
});

export const resetPasswordSchema = emailOtpSchema.extend({
    code: z.string().regex(/^\d{6}$/),
    newPassword: passwordSchema,
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
