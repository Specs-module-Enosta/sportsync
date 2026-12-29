ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "username" varchar(30);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "auth_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "venues" ADD COLUMN IF NOT EXISTS "open_time" varchar(5) DEFAULT '00:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "venues" ADD COLUMN IF NOT EXISTS "close_time" varchar(5) DEFAULT '24:00' NOT NULL;--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_username_unique' AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE "users" ADD CONSTRAINT "users_username_unique" UNIQUE("username");
  END IF;
END $$;--> statement-breakpoint
-- Normalize existing Vietnamese phones. If two legacy accounts share a canonical phone,
-- the existing unique constraint aborts migration; reconcile those accounts explicitly.
UPDATE "users"
SET "phone" = CASE
  WHEN regexp_replace("phone", '[[:space:]()-]', '', 'g') LIKE '+84%'
    THEN '0' || substr(regexp_replace("phone", '[[:space:]()-]', '', 'g'), 4)
  WHEN regexp_replace("phone", '[[:space:]()-]', '', 'g') LIKE '0084%'
    THEN '0' || substr(regexp_replace("phone", '[[:space:]()-]', '', 'g'), 5)
  ELSE regexp_replace("phone", '[[:space:]()-]', '', 'g')
END
WHERE "phone" IS NOT NULL;
