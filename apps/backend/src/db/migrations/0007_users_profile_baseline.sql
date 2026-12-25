ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "display_name" varchar(80) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "bio" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "ready_to_play" boolean DEFAULT false NOT NULL;
