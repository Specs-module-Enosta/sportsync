ALTER TABLE "wallet_transactions" ALTER COLUMN "to_wallet_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "match_payments" ADD COLUMN "method" varchar(20) DEFAULT 'PAYOS' NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD COLUMN "match_payment_id" uuid;--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_match_payment_id_match_payments_id_fk" FOREIGN KEY ("match_payment_id") REFERENCES "public"."match_payments"("id") ON DELETE no action ON UPDATE no action;