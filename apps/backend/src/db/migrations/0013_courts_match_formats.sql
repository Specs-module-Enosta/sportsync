ALTER TABLE "courts" ADD COLUMN IF NOT EXISTS "match_formats" jsonb DEFAULT '[]'::jsonb NOT NULL;
