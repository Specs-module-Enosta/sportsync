ALTER TABLE "match_rooms" ADD COLUMN "team_name" varchar(120) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "play_type" varchar(20) DEFAULT 'FRIENDLY' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "level" varchar(20) DEFAULT 'ANY' NOT NULL;