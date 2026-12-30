ALTER TABLE "venues" ADD COLUMN IF NOT EXISTS "image_url" text;--> statement-breakpoint
ALTER TABLE "venues" ADD COLUMN IF NOT EXISTS "image_public_id" text;--> statement-breakpoint
ALTER TABLE "court_bookings" ADD COLUMN IF NOT EXISTS "match_room_id" uuid;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "court_bookings_match_room_idx" ON "court_bookings" USING btree ("match_room_id");
