ALTER TABLE "time_entries" ADD COLUMN "is_deleted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "time_entries" DROP COLUMN "status";--> statement-breakpoint
DROP TYPE "public"."time_entry_status";