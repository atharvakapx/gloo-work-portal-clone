ALTER TABLE "time_entries" DROP CONSTRAINT "billable_rate_check";--> statement-breakpoint
ALTER TABLE "time_entries" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "time_entries" ALTER COLUMN "type" SET DEFAULT 'time_block'::text;--> statement-breakpoint
UPDATE "time_entries" SET "type" = 'billed_task' WHERE "type" = 'task';--> statement-breakpoint
DROP TYPE "public"."time_entry_type";--> statement-breakpoint
CREATE TYPE "public"."time_entry_type" AS ENUM('time_block', 'meeting', 'billed_task', 'unbilled_task', 'leave');--> statement-breakpoint
ALTER TABLE "time_entries" ALTER COLUMN "type" SET DEFAULT 'time_block'::time_entry_type;--> statement-breakpoint
ALTER TABLE "time_entries" ALTER COLUMN "type" SET DATA TYPE time_entry_type USING "type"::time_entry_type;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "is_billable" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "time_entries" DROP COLUMN "is_billable";