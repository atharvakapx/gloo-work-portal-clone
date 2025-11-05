CREATE TABLE "client_contacts" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"client_id" text NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"is_primary" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
DROP INDEX "client_name_idx";--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "additional_links" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "client_contacts" ADD CONSTRAINT "client_contacts_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "client_contact_name_idx" ON "client_contacts" USING gin (to_tsvector('english', "name"));--> statement-breakpoint
ALTER TABLE "clients" DROP COLUMN "name";--> statement-breakpoint
ALTER TABLE "clients" DROP COLUMN "email";