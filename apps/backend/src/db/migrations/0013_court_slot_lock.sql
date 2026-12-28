ALTER TABLE "court_slots" ADD COLUMN IF NOT EXISTS "locked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "court_slots" ADD COLUMN IF NOT EXISTS "lock_reason" varchar(255);--> statement-breakpoint
ALTER TABLE "court_slots" ADD COLUMN IF NOT EXISTS "locked_by_user_id" uuid;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'court_slots_locked_by_user_id_users_id_fk'
  ) THEN
    ALTER TABLE "court_slots" ADD CONSTRAINT "court_slots_locked_by_user_id_users_id_fk"
      FOREIGN KEY ("locked_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
  END IF;
END $$;
