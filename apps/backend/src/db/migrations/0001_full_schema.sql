-- Preserve legacy users and their original IDs/names while introducing UUID IDs.
-- Legacy accounts cannot authenticate until a separate password-reset flow exists.
ALTER TABLE "users" DROP CONSTRAINT "users_pkey";
--> statement-breakpoint
ALTER TABLE "users" RENAME COLUMN "id" TO "legacy_id";
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "id" uuid DEFAULT gen_random_uuid() NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_pkey" PRIMARY KEY ("id");
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_legacy_id_unique" UNIQUE ("legacy_id");
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "name" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "password_hash" varchar(255);
--> statement-breakpoint
UPDATE "users" SET "password_hash" = 'legacy-reset-required:' || gen_random_uuid()::text;
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "password_hash" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "phone" varchar(20);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "role" varchar(30) DEFAULT 'PLAYER' NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "status" varchar(20) DEFAULT 'RESET_REQUIRED' NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "status" DROP DEFAULT;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "reputation_score" smallint DEFAULT 85 NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "reputation_updated_at" timestamp with time zone DEFAULT now() NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "updated_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_phone_unique" UNIQUE ("phone");
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_reputation_score_check" CHECK ("reputation_score" >= 0 and "reputation_score" <= 100);
--> statement-breakpoint
CREATE TABLE "court_bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"court_slot_id" uuid NOT NULL,
	"booked_by_user_id" uuid NOT NULL,
	"booking_type" varchar(20) NOT NULL,
	"status" varchar(20) NOT NULL,
	"total_price" numeric(12, 2) NOT NULL,
	"hold_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deposit_amount" numeric(12, 2) DEFAULT '0' NOT NULL
);

--> statement-breakpoint
CREATE TABLE "court_slots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"court_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "courts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venue_id" uuid NOT NULL,
	"sport_id" smallint NOT NULL,
	"name" varchar(80) NOT NULL,
	"surface_type" varchar(50),
	"status" varchar(20) NOT NULL
);

--> statement-breakpoint
CREATE TABLE "match_attendance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_participant_id" uuid NOT NULL,
	"attendance_status" varchar(20) NOT NULL,
	"checked_by_user_id" uuid,
	"checked_at" timestamp with time zone,
	"note" varchar(255),
	CONSTRAINT "match_attendance_match_participant_id_unique" UNIQUE("match_participant_id")
);

--> statement-breakpoint
CREATE TABLE "match_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_room_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" varchar(20) NOT NULL,
	"waitlist_position" smallint,
	"joined_at" timestamp with time zone NOT NULL,
	"left_at" timestamp with time zone
);

--> statement-breakpoint
CREATE TABLE "match_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_room_id" uuid NOT NULL,
	"reviewer_participant_id" uuid NOT NULL,
	"reviewee_participant_id" uuid NOT NULL,
	"rating" smallint NOT NULL,
	"comment" text,
	"recommended_level" numeric(2, 1),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "match_rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_user_id" uuid NOT NULL,
	"court_booking_id" uuid NOT NULL,
	"min_players" smallint NOT NULL,
	"max_players" smallint NOT NULL,
	"min_level" numeric(2, 1) NOT NULL,
	"max_level" numeric(2, 1) NOT NULL,
	"cutoff_at" timestamp with time zone NOT NULL,
	"status" varchar(20) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_rooms_court_booking_id_unique" UNIQUE("court_booking_id")
);

--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"match_room_id" uuid,
	"court_booking_id" uuid,
	"type" varchar(40) NOT NULL,
	"title" varchar(160) NOT NULL,
	"body" text NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "player_sport_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"sport_id" smallint NOT NULL,
	"skill_level" numeric(2, 1) DEFAULT '1.0' NOT NULL,
	"assessment_source" varchar(30) NOT NULL,
	"assessed_at" timestamp with time zone,
	"last_assessed_by_review_id" uuid,
	CONSTRAINT "player_sport_profiles_skill_level_check" CHECK ("player_sport_profiles"."skill_level" >= 0.0 and "player_sport_profiles"."skill_level" <= 10.0)
);

--> statement-breakpoint
CREATE TABLE "reputation_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"match_review_id" uuid,
	"score_delta" smallint NOT NULL,
	"reason" varchar(200) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by_user_id" uuid,
	"match_participant_id" uuid,
	"event_type" varchar(40) NOT NULL,
	"score_before" smallint NOT NULL,
	"score_after" smallint NOT NULL,
	"idempotency_key" varchar(150) NOT NULL,
	CONSTRAINT "reputation_events_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "reputation_events_score_before_check" CHECK ("reputation_events"."score_before" >= 0 and "reputation_events"."score_before" <= 100),
	CONSTRAINT "reputation_events_score_after_check" CHECK ("reputation_events"."score_after" >= 0 and "reputation_events"."score_after" <= 100)
);

--> statement-breakpoint
CREATE TABLE "sports" (
	"id" smallint PRIMARY KEY GENERATED BY DEFAULT AS IDENTITY (sequence name "sports_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"code" varchar(30) NOT NULL,
	"name" varchar(50) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "sports_code_unique" UNIQUE("code")
);

--> statement-breakpoint
CREATE TABLE "venues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"address" text NOT NULL,
	"area_name" varchar(120) NOT NULL,
	"city" varchar(120) DEFAULT 'Da Nang' NOT NULL,
	"status" varchar(20) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "wallet_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_wallet_id" uuid,
	"to_wallet_id" uuid NOT NULL,
	"initiated_by_user_id" uuid NOT NULL,
	"match_participant_id" uuid,
	"court_booking_id" uuid,
	"transaction_type" varchar(30) NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"status" varchar(20) NOT NULL,
	"description" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);

--> statement-breakpoint
CREATE TABLE "wallets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"wallet_type" varchar(20) NOT NULL,
	"user_id" uuid,
	"match_room_id" uuid,
	"balance" numeric(12, 2) DEFAULT '0' NOT NULL,
	"status" varchar(20) DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone,
	CONSTRAINT "wallets_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "wallets_match_room_id_unique" UNIQUE("match_room_id")
);

--> statement-breakpoint
ALTER TABLE "court_bookings" ADD CONSTRAINT "court_bookings_court_slot_id_court_slots_id_fk" FOREIGN KEY ("court_slot_id") REFERENCES "public"."court_slots"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "court_bookings" ADD CONSTRAINT "court_bookings_booked_by_user_id_users_id_fk" FOREIGN KEY ("booked_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "court_slots" ADD CONSTRAINT "court_slots_court_id_courts_id_fk" FOREIGN KEY ("court_id") REFERENCES "public"."courts"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "courts" ADD CONSTRAINT "courts_venue_id_venues_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."venues"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "courts" ADD CONSTRAINT "courts_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "match_attendance" ADD CONSTRAINT "match_attendance_match_participant_id_match_participants_id_fk" FOREIGN KEY ("match_participant_id") REFERENCES "public"."match_participants"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "match_attendance" ADD CONSTRAINT "match_attendance_checked_by_user_id_users_id_fk" FOREIGN KEY ("checked_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "match_participants" ADD CONSTRAINT "match_participants_match_room_id_match_rooms_id_fk" FOREIGN KEY ("match_room_id") REFERENCES "public"."match_rooms"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "match_participants" ADD CONSTRAINT "match_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "match_reviews" ADD CONSTRAINT "match_reviews_match_room_id_match_rooms_id_fk" FOREIGN KEY ("match_room_id") REFERENCES "public"."match_rooms"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "match_reviews" ADD CONSTRAINT "match_reviews_reviewer_participant_id_match_participants_id_fk" FOREIGN KEY ("reviewer_participant_id") REFERENCES "public"."match_participants"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "match_reviews" ADD CONSTRAINT "match_reviews_reviewee_participant_id_match_participants_id_fk" FOREIGN KEY ("reviewee_participant_id") REFERENCES "public"."match_participants"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "match_rooms" ADD CONSTRAINT "match_rooms_host_user_id_users_id_fk" FOREIGN KEY ("host_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "match_rooms" ADD CONSTRAINT "match_rooms_court_booking_id_court_bookings_id_fk" FOREIGN KEY ("court_booking_id") REFERENCES "public"."court_bookings"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_match_room_id_match_rooms_id_fk" FOREIGN KEY ("match_room_id") REFERENCES "public"."match_rooms"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_court_booking_id_court_bookings_id_fk" FOREIGN KEY ("court_booking_id") REFERENCES "public"."court_bookings"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "player_sport_profiles" ADD CONSTRAINT "player_sport_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "player_sport_profiles" ADD CONSTRAINT "player_sport_profiles_sport_id_sports_id_fk" FOREIGN KEY ("sport_id") REFERENCES "public"."sports"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "player_sport_profiles" ADD CONSTRAINT "player_sport_profiles_last_assessed_by_review_id_match_reviews_id_fk" FOREIGN KEY ("last_assessed_by_review_id") REFERENCES "public"."match_reviews"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reputation_events" ADD CONSTRAINT "reputation_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reputation_events" ADD CONSTRAINT "reputation_events_match_review_id_match_reviews_id_fk" FOREIGN KEY ("match_review_id") REFERENCES "public"."match_reviews"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reputation_events" ADD CONSTRAINT "reputation_events_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reputation_events" ADD CONSTRAINT "reputation_events_match_participant_id_match_participants_id_fk" FOREIGN KEY ("match_participant_id") REFERENCES "public"."match_participants"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "venues" ADD CONSTRAINT "venues_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_from_wallet_id_wallets_id_fk" FOREIGN KEY ("from_wallet_id") REFERENCES "public"."wallets"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_to_wallet_id_wallets_id_fk" FOREIGN KEY ("to_wallet_id") REFERENCES "public"."wallets"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_initiated_by_user_id_users_id_fk" FOREIGN KEY ("initiated_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_match_participant_id_match_participants_id_fk" FOREIGN KEY ("match_participant_id") REFERENCES "public"."match_participants"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_court_booking_id_court_bookings_id_fk" FOREIGN KEY ("court_booking_id") REFERENCES "public"."court_bookings"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_match_room_id_match_rooms_id_fk" FOREIGN KEY ("match_room_id") REFERENCES "public"."match_rooms"("id") ON DELETE no action ON UPDATE no action;
