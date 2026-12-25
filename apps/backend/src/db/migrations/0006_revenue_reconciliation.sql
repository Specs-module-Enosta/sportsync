CREATE TABLE "reconciliation_statements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venue_id" uuid NOT NULL,
	"period_key" varchar(10) NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"booking_count" integer NOT NULL,
	"court_revenue" bigint NOT NULL,
	"service_fee_rate_bps" integer NOT NULL,
	"service_fee" bigint NOT NULL,
	"reconciliation_amount" bigint NOT NULL,
	"status" varchar(40) NOT NULL,
	"partner_note" varchar(500),
	"partner_action_at" timestamp with time zone,
	"partner_action_by_user_id" uuid,
	"dispute_reason" varchar(500),
	"disputed_at" timestamp with time zone,
	"resolution" varchar(20),
	"resolution_note" varchar(500),
	"resolved_at" timestamp with time zone,
	"resolved_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reconciliation_statements" ADD CONSTRAINT "reconciliation_statements_venue_id_venues_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."venues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_statements" ADD CONSTRAINT "reconciliation_statements_partner_action_by_user_id_users_id_fk" FOREIGN KEY ("partner_action_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_statements" ADD CONSTRAINT "reconciliation_statements_resolved_by_user_id_users_id_fk" FOREIGN KEY ("resolved_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "reconciliation_statements_venue_period_unique" ON "reconciliation_statements" USING btree ("venue_id","period_key");--> statement-breakpoint
CREATE INDEX "reconciliation_statements_status_idx" ON "reconciliation_statements" USING btree ("status");