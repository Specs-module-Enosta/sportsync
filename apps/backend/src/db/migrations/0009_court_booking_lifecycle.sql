CREATE TABLE "booking_manual_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"action" varchar(40) NOT NULL,
	"payment_method" varchar(20),
	"amount" numeric(12, 2),
	"reference" varchar(120),
	"note" varchar(500),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "booking_manual_events" ADD CONSTRAINT "booking_manual_events_booking_id_court_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."court_bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_manual_events" ADD CONSTRAINT "booking_manual_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_manual_events_booking_idx" ON "booking_manual_events" USING btree ("booking_id");