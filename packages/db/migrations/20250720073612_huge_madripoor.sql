ALTER TABLE "users" RENAME COLUMN "image" TO "image_id";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_deleted" boolean;