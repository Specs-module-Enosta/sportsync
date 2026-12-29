ALTER TABLE "notifications" ADD COLUMN "category" varchar(40) DEFAULT 'SYSTEM' NOT NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "entity_type" varchar(40);--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "entity_id" varchar(120);--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "target_url" varchar(512);--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "dedupe_key" varchar(180);--> statement-breakpoint
CREATE INDEX "notifications_user_created_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_user_unread_idx" ON "notifications" USING btree ("user_id","read_at","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_dedupe_key_unique" ON "notifications" USING btree ("dedupe_key");
