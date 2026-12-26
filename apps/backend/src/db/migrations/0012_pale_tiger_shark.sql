CREATE TABLE "urgent_player_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_user_id" uuid NOT NULL,
	"match_room_id" uuid NOT NULL,
	"needed_players" smallint NOT NULL,
	"radius_km" smallint NOT NULL,
	"status" varchar(20) DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "urgent_player_requests" ADD CONSTRAINT "urgent_player_requests_host_user_id_users_id_fk" FOREIGN KEY ("host_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "urgent_player_requests" ADD CONSTRAINT "urgent_player_requests_match_room_id_match_rooms_id_fk" FOREIGN KEY ("match_room_id") REFERENCES "public"."match_rooms"("id") ON DELETE no action ON UPDATE no action;