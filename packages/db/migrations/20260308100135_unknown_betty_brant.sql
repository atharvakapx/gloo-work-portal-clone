ALTER TABLE "costs" ADD COLUMN "end_date" date;--> statement-breakpoint
ALTER TABLE "costs" ADD COLUMN "is_ongoing" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "additional_links" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "project_invoices" ADD COLUMN "status" text DEFAULT 'new' NOT NULL;--> statement-breakpoint
ALTER TABLE "project_invoices" DROP COLUMN "is_paid";