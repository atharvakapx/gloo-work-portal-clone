ALTER TABLE "leads" ALTER COLUMN "estimated_value" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "estimated_cost" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "project_name" text;