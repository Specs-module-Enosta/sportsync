ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "team_name" varchar(120) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "play_type" varchar(20) DEFAULT 'FRIENDLY' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "level" varchar(20) DEFAULT 'ANY' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "hidden_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "hidden_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "hidden_reason" varchar(500);
