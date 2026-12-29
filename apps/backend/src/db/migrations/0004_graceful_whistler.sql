ALTER TABLE "court_bookings" ADD COLUMN "match_room_id" uuid;--> statement-breakpoint
CREATE INDEX "court_bookings_match_room_idx" ON "court_bookings" USING btree ("match_room_id");