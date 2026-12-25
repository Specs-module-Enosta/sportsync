CREATE TABLE "wallet_topup_webhooks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topup_id" uuid NOT NULL,
	"event_key" varchar(255) NOT NULL,
	"status" varchar(20) DEFAULT 'PROCESSED' NOT NULL,
	"amount" integer,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	CONSTRAINT "wallet_topup_webhooks_event_key_unique" UNIQUE("event_key")
);
--> statement-breakpoint
CREATE TABLE "wallet_topups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"order_code" bigint NOT NULL,
	"status" varchar(20) NOT NULL,
	"checkout_url" text,
	"qr_code" text,
	"expires_at" timestamp with time zone NOT NULL,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_topups_order_code_unique" UNIQUE("order_code")
);
--> statement-breakpoint
ALTER TABLE "wallet_topup_webhooks" ADD CONSTRAINT "wallet_topup_webhooks_topup_id_wallet_topups_id_fk" FOREIGN KEY ("topup_id") REFERENCES "public"."wallet_topups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_topups" ADD CONSTRAINT "wallet_topups_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;