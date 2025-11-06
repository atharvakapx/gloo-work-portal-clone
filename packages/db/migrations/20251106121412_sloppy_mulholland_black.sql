CREATE TABLE "client_contacts" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"client_id" text NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"is_primary" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_users" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"service_id" text NOT NULL,
	"user_id" text NOT NULL,
	"s_hours" numeric(5, 2) NOT NULL,
	"ns_hours" numeric(5, 2) NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clients" RENAME COLUMN "name" TO "organization_name";--> statement-breakpoint
ALTER TABLE "services" DROP CONSTRAINT "services_assigned_to_users_id_fk";
--> statement-breakpoint
DROP INDEX "client_name_idx";--> statement-breakpoint
ALTER TABLE "passwords" ALTER COLUMN "category" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "additional_links" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "costs" ADD COLUMN "name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "costs" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "costs" ADD COLUMN "users_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "costs" ADD COLUMN "total_cost" numeric(10, 2) DEFAULT '0.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "client_contacts" ADD CONSTRAINT "client_contacts_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_users" ADD CONSTRAINT "service_users_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_users" ADD CONSTRAINT "service_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "client_contact_name_idx" ON "client_contacts" USING gin (to_tsvector('english', "name"));--> statement-breakpoint
CREATE INDEX "service_user_unique_idx" ON "service_users" USING btree ("service_id","user_id");--> statement-breakpoint
ALTER TABLE "passwords" ADD CONSTRAINT "passwords_category_password_categories_name_fk" FOREIGN KEY ("category") REFERENCES "public"."password_categories"("name") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "client_organization_name_idx" ON "clients" USING gin (to_tsvector('english', "organization_name"));--> statement-breakpoint
ALTER TABLE "clients" DROP COLUMN "email";--> statement-breakpoint
ALTER TABLE "services" DROP COLUMN "assigned_to";--> statement-breakpoint
ALTER TABLE "services" DROP COLUMN "s_hours";--> statement-breakpoint
ALTER TABLE "services" DROP COLUMN "ns_hours";