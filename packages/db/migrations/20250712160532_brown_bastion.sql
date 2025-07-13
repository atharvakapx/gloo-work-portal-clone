ALTER TABLE "uploads" ADD COLUMN "status" text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "uploads" ADD COLUMN "is_public" boolean NOT NULL;