ALTER TABLE "project_submissions" ADD COLUMN "additional_links" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "task_submissions" ADD COLUMN "additional_links" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "additional_links" jsonb DEFAULT '[]'::jsonb;