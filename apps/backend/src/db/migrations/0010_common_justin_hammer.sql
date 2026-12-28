CREATE TABLE "admin_audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"entity_type" varchar(40) NOT NULL,
	"entity_id" varchar(64) NOT NULL,
	"action" varchar(60) NOT NULL,
	"note" varchar(500),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "platform_settings" (
	"id" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"system_name" varchar(120) DEFAULT 'SportSync' NOT NULL,
	"support_email" varchar(255),
	"support_phone" varchar(30),
	"maintenance_start_at" timestamp with time zone,
	"maintenance_end_at" timestamp with time zone,
	"maintenance_message" text DEFAULT '' NOT NULL,
	"maintenance_active" boolean DEFAULT false NOT NULL,
	"payment_timeout_minutes" integer,
	"withdrawal_cutoff_hours" integer,
	"booking_cancel_cutoff_hours" integer,
	"cancellation_policy" text DEFAULT '' NOT NULL,
	"draft" jsonb,
	"last_apply_note" varchar(500),
	"last_applied_at" timestamp with time zone,
	"last_applied_by_user_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by_user_id" uuid
);
--> statement-breakpoint
CREATE TABLE "reputation_appeals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"reputation_event_id" uuid,
	"reason" varchar(1000) NOT NULL,
	"evidence" text,
	"status" varchar(20) DEFAULT 'PENDING' NOT NULL,
	"decision_note" varchar(500),
	"decided_by_user_id" uuid,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "violation_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_user_id" uuid NOT NULL,
	"reported_user_id" uuid NOT NULL,
	"match_room_id" uuid,
	"category" varchar(40) NOT NULL,
	"description" text NOT NULL,
	"status" varchar(30) DEFAULT 'PENDING' NOT NULL,
	"resolution_note" varchar(500),
	"handled_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "venues" ADD COLUMN "suspended_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "venues" ADD COLUMN "suspended_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "venues" ADD COLUMN "suspension_reason" varchar(500);--> statement-breakpoint
ALTER TABLE "match_reviews" ADD COLUMN "moderation_status" varchar(20) DEFAULT 'VISIBLE' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_reviews" ADD COLUMN "moderation_note" varchar(500);--> statement-breakpoint
ALTER TABLE "match_reviews" ADD COLUMN "moderated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_reviews" ADD COLUMN "moderated_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "hidden_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "hidden_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD COLUMN "hidden_reason" varchar(500);--> statement-breakpoint
ALTER TABLE "match_refunds" ADD COLUMN "reconciliation_status" varchar(20) DEFAULT 'NONE' NOT NULL;--> statement-breakpoint
ALTER TABLE "match_refunds" ADD COLUMN "reconciliation_note" varchar(500);--> statement-breakpoint
ALTER TABLE "match_refunds" ADD COLUMN "reconciliation_requested_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_refunds" ADD COLUMN "reconciliation_requested_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "match_refunds" ADD COLUMN "reconciliation_resolved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "match_refunds" ADD COLUMN "reconciliation_resolved_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "admin_audit_log" ADD CONSTRAINT "admin_audit_log_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_settings" ADD CONSTRAINT "platform_settings_last_applied_by_user_id_users_id_fk" FOREIGN KEY ("last_applied_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_settings" ADD CONSTRAINT "platform_settings_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reputation_appeals" ADD CONSTRAINT "reputation_appeals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reputation_appeals" ADD CONSTRAINT "reputation_appeals_reputation_event_id_reputation_events_id_fk" FOREIGN KEY ("reputation_event_id") REFERENCES "public"."reputation_events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reputation_appeals" ADD CONSTRAINT "reputation_appeals_decided_by_user_id_users_id_fk" FOREIGN KEY ("decided_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violation_reports" ADD CONSTRAINT "violation_reports_reporter_user_id_users_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violation_reports" ADD CONSTRAINT "violation_reports_reported_user_id_users_id_fk" FOREIGN KEY ("reported_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violation_reports" ADD CONSTRAINT "violation_reports_match_room_id_match_rooms_id_fk" FOREIGN KEY ("match_room_id") REFERENCES "public"."match_rooms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violation_reports" ADD CONSTRAINT "violation_reports_handled_by_user_id_users_id_fk" FOREIGN KEY ("handled_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_audit_log_entity_idx" ON "admin_audit_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "admin_audit_log_created_at_idx" ON "admin_audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "reputation_appeals_status_idx" ON "reputation_appeals" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "violation_reports_status_idx" ON "violation_reports" USING btree ("status","created_at");--> statement-breakpoint
ALTER TABLE "venues" ADD CONSTRAINT "venues_suspended_by_user_id_users_id_fk" FOREIGN KEY ("suspended_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_reviews" ADD CONSTRAINT "match_reviews_moderated_by_user_id_users_id_fk" FOREIGN KEY ("moderated_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_rooms" ADD CONSTRAINT "match_rooms_hidden_by_user_id_users_id_fk" FOREIGN KEY ("hidden_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_refunds" ADD CONSTRAINT "match_refunds_reconciliation_requested_by_user_id_users_id_fk" FOREIGN KEY ("reconciliation_requested_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_refunds" ADD CONSTRAINT "match_refunds_reconciliation_resolved_by_user_id_users_id_fk" FOREIGN KEY ("reconciliation_resolved_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;