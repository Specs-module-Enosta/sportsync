ALTER TABLE "users" ADD COLUMN "display_name" varchar(80) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "bio" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ready_to_play" boolean DEFAULT false NOT NULL;