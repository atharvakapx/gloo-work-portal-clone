ALTER TABLE "users" ALTER COLUMN "is_deleted" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "is_deleted" SET NOT NULL;