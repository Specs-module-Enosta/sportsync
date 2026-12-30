-- Older databases can have numeric(2,1) here even though the current schema
-- allows 10.0. Widen only the legacy type; never narrow an existing column.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'match_rooms'
      AND column_name = 'max_level' AND numeric_precision < 3 AND numeric_scale = 1
  ) THEN
    ALTER TABLE "match_rooms" ALTER COLUMN "max_level" TYPE numeric(3, 1);
  END IF;
END $$;--> statement-breakpoint
-- Reconcile installations that recorded the wallet migration without all its columns.
ALTER TABLE "wallet_transactions" ALTER COLUMN "to_wallet_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "match_payments" ADD COLUMN IF NOT EXISTS "method" varchar(20) DEFAULT 'PAYOS' NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_transactions" ADD COLUMN IF NOT EXISTS "match_payment_id" uuid;--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.wallet_transactions'::regclass
      AND conname = 'wallet_transactions_match_payment_id_match_payments_id_fk'
  ) THEN
    ALTER TABLE "wallet_transactions"
      ADD CONSTRAINT "wallet_transactions_match_payment_id_match_payments_id_fk"
      FOREIGN KEY ("match_payment_id") REFERENCES "public"."match_payments"("id")
      ON DELETE no action ON UPDATE no action NOT VALID;
  END IF;
END $$;
