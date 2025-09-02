CREATE TABLE "password_categories" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"created_by" text NOT NULL,
	"name" text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
ALTER TABLE "password_categories" ADD CONSTRAINT "password_categories_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_name_idx" ON "users" USING gin (to_tsvector('english', "name"));--> statement-breakpoint
CREATE INDEX "client_name_idx" ON "clients" USING gin (to_tsvector('english', "name"));--> statement-breakpoint
CREATE INDEX "project_title_idx" ON "projects" USING gin (to_tsvector('english', "title"));