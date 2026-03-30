ALTER TABLE "project_access" RENAME COLUMN "s_hours" TO "b_hours";--> statement-breakpoint
ALTER TABLE "project_access" RENAME COLUMN "ns_hours" TO "nb_hours";--> statement-breakpoint
ALTER TABLE "service_users" RENAME COLUMN "s_hours" TO "b_hours";--> statement-breakpoint
ALTER TABLE "service_users" RENAME COLUMN "ns_hours" TO "nb_hours";--> statement-breakpoint
ALTER TABLE "time_entries" DROP CONSTRAINT "time_range_check";--> statement-breakpoint
ALTER TABLE "costs" ALTER COLUMN "renewal_type" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "costs" ALTER COLUMN "renewal_date" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "time_entries" ALTER COLUMN "start_time" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "time_entries" ALTER COLUMN "end_time" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "expense_items" ADD COLUMN "is_deleted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "expense_items" ADD COLUMN "deleted_by" text;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "is_deleted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "deleted_by" text;--> statement-breakpoint
ALTER TABLE "project_submissions" ADD COLUMN "is_read" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "project_submissions" ADD COLUMN "is_answered" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "task_submissions" ADD COLUMN "is_answered" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "start_time" time;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "end_time" time;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "estimated_hours" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "lead_id" text;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "is_unscheduled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "expense_items" ADD CONSTRAINT "expense_items_deleted_by_users_id_fk" FOREIGN KEY ("deleted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_deleted_by_users_id_fk" FOREIGN KEY ("deleted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_entries" ADD CONSTRAINT "time_entries_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_entries" ADD CONSTRAINT "time_range_check" CHECK ("time_entries"."is_unscheduled" = true OR "time_entries"."all_day" = true OR ("time_entries"."start_time" IS NOT NULL AND "time_entries"."end_time" IS NOT NULL AND "time_entries"."end_time" > "time_entries"."start_time"));