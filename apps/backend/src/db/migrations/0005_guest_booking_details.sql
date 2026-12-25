ALTER TABLE "court_bookings" ADD COLUMN "guest_name" varchar(120);--> statement-breakpoint
ALTER TABLE "court_bookings" ADD COLUMN "guest_phone" varchar(20);--> statement-breakpoint
ALTER TABLE "court_bookings" ADD COLUMN "note" varchar(500);--> statement-breakpoint
ALTER TABLE "court_bookings" ADD COLUMN "payment_method" varchar(20);--> statement-breakpoint
ALTER TABLE "court_bookings" ADD COLUMN "payment_status" varchar(20);
