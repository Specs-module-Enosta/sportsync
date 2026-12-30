-- Legacy databases kept this booking reference NOT NULL even though manual
-- matches have no court booking. Relaxing it preserves all existing rows.
ALTER TABLE "match_rooms" ALTER COLUMN "court_booking_id" DROP NOT NULL;
