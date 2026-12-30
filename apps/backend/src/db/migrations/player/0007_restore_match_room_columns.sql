ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "host_user_id" uuid;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "court_booking_id" uuid;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "location_type" varchar(20) DEFAULT 'PARTNER_VENUE' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "sport_id" smallint;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "location_name" varchar(120);--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "location_address" text;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "starts_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "ends_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "min_players" smallint;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "max_players" smallint;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "min_level" numeric(3, 1);--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "max_level" numeric(3, 1);--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "cutoff_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "hold_minutes" integer;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "settlement_timeout_minutes" integer;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "deposit_amount" integer;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "court_price" integer;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "settlement_deadline" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "cancel_reason" varchar(255);--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "closed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "status" varchar(20);--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "match_participants" ADD COLUMN IF NOT EXISTS "match_room_id" uuid;--> statement-breakpoint
ALTER TABLE "match_participants" ADD COLUMN IF NOT EXISTS "user_id" uuid;--> statement-breakpoint
ALTER TABLE "match_participants" ADD COLUMN IF NOT EXISTS "status" varchar(20);--> statement-breakpoint
ALTER TABLE "match_participants" ADD COLUMN IF NOT EXISTS "waitlist_position" smallint;--> statement-breakpoint
ALTER TABLE "match_participants" ADD COLUMN IF NOT EXISTS "joined_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "match_participants" ADD COLUMN IF NOT EXISTS "hold_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_participants" ADD COLUMN IF NOT EXISTS "left_at" timestamp with time zone;
