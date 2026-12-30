export type AuthUser = {
    id: string;
    role: string;
    authVersion?: number;
    email: string | null;
    username?: string | null;
    phone?: string | null;
};

export type AppEnv = {
    Bindings: {
        DATABASE_URL?: string;
        CORS_ALLOWED_ORIGIN?: string;
        AUTH_SECRET?: string;
        RESEND_API_KEY?: string;
        EMAIL_FROM?: string;
        PAYOS_CLIENT_ID?: string;
        PAYOS_API_KEY?: string;
        PAYOS_CHECKSUM_KEY?: string;
        PAYOS_API_URL?: string;
        PAYOS_RETURN_URL?: string;
        PAYOS_CANCEL_URL?: string;
        FIREBASE_PROJECT_ID?: string;
        FIREBASE_CLIENT_EMAIL?: string;
        FIREBASE_PRIVATE_KEY?: string;
        CLOUDINARY_URL?: string;
    };
    Variables: {
        authUser: AuthUser;
    };
};
