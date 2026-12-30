CREATE TABLE IF NOT EXISTS "auth_otp_challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"purpose" varchar(30) NOT NULL,
	"code_hash" varchar(64) NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_sent_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "auth_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "auth_otp_challenges_email_purpose_unique" ON "auth_otp_challenges" USING btree ("email","purpose");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "auth_otp_challenges_expires_at_idx" ON "auth_otp_challenges" USING btree ("expires_at");
