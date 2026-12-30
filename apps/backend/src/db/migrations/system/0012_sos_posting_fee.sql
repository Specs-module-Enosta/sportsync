ALTER TABLE "platform_settings" ADD COLUMN IF NOT EXISTS "sos_posting_fee" integer DEFAULT 10000 NOT NULL;
