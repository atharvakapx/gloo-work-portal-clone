ALTER TABLE "passwords" ALTER COLUMN "category" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "organization_name" text;