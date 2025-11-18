CREATE TABLE "quotation_services" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"quotation_id" text NOT NULL,
	"service_id" text NOT NULL,
	CONSTRAINT "quotation_service_pk" PRIMARY KEY("quotation_id","service_id")
);
--> statement-breakpoint
ALTER TABLE "quotations" ADD COLUMN "total_external_costs" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "quotations" ADD COLUMN "total_cost" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "quotations" ADD COLUMN "pricing_type" text DEFAULT 'suggested' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotation_services" ADD CONSTRAINT "quotation_services_quotation_id_quotations_id_fk" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotation_services" ADD CONSTRAINT "quotation_services_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "services" DROP COLUMN "base_cost";--> statement-breakpoint
ALTER TABLE "services" DROP COLUMN "agency_cost";