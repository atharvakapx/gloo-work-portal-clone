ALTER TABLE "campaign_logs" ADD COLUMN "spent_amount_from" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "campaign_logs" ADD COLUMN "spent_amount_to" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "additional_links" jsonb DEFAULT '[]'::jsonb;