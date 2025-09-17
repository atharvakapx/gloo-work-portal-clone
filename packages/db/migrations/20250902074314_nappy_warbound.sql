ALTER TABLE "passwords" ALTER COLUMN "password" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "passwords" ADD COLUMN "is_password_required" boolean DEFAULT false NOT NULL;