CREATE TABLE "match_audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_room_id" uuid NOT NULL,
	"actor_user_id" uuid,
	"action" varchar(50) NOT NULL,
	"details" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "match_payment_webhooks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"event_key" varchar(255) NOT NULL,
	"status" varchar(20) DEFAULT 'PROCESSED' NOT NULL,
	"amount" integer,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	CONSTRAINT "match_payment_webhooks_event_key_unique" UNIQUE("event_key")
);
--> statement-breakpoint
CREATE TABLE "match_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_room_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"match_participant_id" uuid,
	"kind" varchar(20) NOT NULL,
	"amount" integer NOT NULL,
	"order_code" bigint NOT NULL,
	"status" varchar(20) NOT NULL,
	"checkout_url" text,
	"qr_code" text,
	"expires_at" timestamp with time zone NOT NULL,
	"paid_at" timestamp with time zone,
	"refunded_amount" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_payments_order_code_unique" UNIQUE("order_code")
);
--> statement-breakpoint
CREATE TABLE "match_refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"match_room_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"reason" varchar(255) NOT NULL,
	"status" varchar(20) DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_refunds_payment_id_unique" UNIQUE("payment_id")
);
--> statement-breakpoint
ALTER TABLE "match_participants" ADD COLUMN "hold_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "hold_minutes" integer;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "settlement_timeout_minutes" integer;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "deposit_amount" integer;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "court_price" integer;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "settlement_deadline" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "cancel_reason" varchar(255);--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "closed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sports" ADD COLUMN "default_deposit_amount" integer;--> statement-breakpoint
ALTER TABLE "sports" ADD COLUMN "hold_minutes" integer DEFAULT 10;--> statement-breakpoint
ALTER TABLE "sports" ADD COLUMN "cutoff_minutes" integer;--> statement-breakpoint
ALTER TABLE "sports" ADD COLUMN "settlement_timeout_minutes" integer;--> statement-breakpoint
ALTER TABLE "match_audit_log" ADD CONSTRAINT "match_audit_log_match_room_id_match_rooms_id_fk" FOREIGN KEY ("match_room_id") REFERENCES "public"."match_rooms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_audit_log" ADD CONSTRAINT "match_audit_log_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_payment_webhooks" ADD CONSTRAINT "match_payment_webhooks_payment_id_match_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."match_payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_payments" ADD CONSTRAINT "match_payments_match_room_id_match_rooms_id_fk" FOREIGN KEY ("match_room_id") REFERENCES "public"."match_rooms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_payments" ADD CONSTRAINT "match_payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_payments" ADD CONSTRAINT "match_payments_match_participant_id_match_participants_id_fk" FOREIGN KEY ("match_participant_id") REFERENCES "public"."match_participants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_refunds" ADD CONSTRAINT "match_refunds_payment_id_match_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."match_payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_refunds" ADD CONSTRAINT "match_refunds_match_room_id_match_rooms_id_fk" FOREIGN KEY ("match_room_id") REFERENCES "public"."match_rooms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_refunds" ADD CONSTRAINT "match_refunds_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "court_bookings_active_slot_unique" ON "court_bookings" USING btree ("court_slot_id") WHERE "court_bookings"."status" IN ('PENDING_APPROVAL', 'APPROVED', 'CONFIRMED');