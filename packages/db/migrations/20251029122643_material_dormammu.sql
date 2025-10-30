ALTER TABLE "leads" ADD COLUMN "classification" text DEFAULT 'project' NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "priority";