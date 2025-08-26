CREATE TABLE "departments" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"created_by" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"base_rate_per_hour" smallint,
	"agency_rate_per_hour" smallint
);
--> statement-breakpoint
CREATE TABLE "department_users" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"department_id" text NOT NULL,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_recipients" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"notification_id" text NOT NULL,
	"user_id" text,
	"email" text,
	"discord_user_id" text,
	"channel" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"sent_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"read_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"error_message" text,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"job_id" text,
	CONSTRAINT "recipients_at_least_one_type_check" CHECK ((user_id IS NOT NULL OR email IS NOT NULL OR discord_user_id IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"link" text,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"triggered_by_user_id" text
);
--> statement-breakpoint
CREATE TABLE "quotations" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"created_by" text NOT NULL,
	"client_id" text NOT NULL,
	"project_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" RENAME COLUMN "cost_per_hour" TO "base_cost_per_hour";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "agency_cost_per_hour" smallint;--> statement-breakpoint
ALTER TABLE "departments" ADD CONSTRAINT "departments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "department_users" ADD CONSTRAINT "department_users_department_id_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "department_users" ADD CONSTRAINT "department_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_recipients" ADD CONSTRAINT "notification_recipients_notification_id_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_recipients" ADD CONSTRAINT "notification_recipients_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_triggered_by_user_id_users_id_fk" FOREIGN KEY ("triggered_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotations" ADD CONSTRAINT "quotations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotations" ADD CONSTRAINT "quotations_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotations" ADD CONSTRAINT "quotations_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "department_user_unique" ON "department_users" USING btree ("department_id","user_id");--> statement-breakpoint
CREATE INDEX "recipients_notification_id_idx" ON "notification_recipients" USING btree ("notification_id");--> statement-breakpoint
CREATE INDEX "recipients_user_id_idx" ON "notification_recipients" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "recipients_email_idx" ON "notification_recipients" USING btree ("email");--> statement-breakpoint
CREATE INDEX "recipients_discord_user_id_idx" ON "notification_recipients" USING btree ("discord_user_id");--> statement-breakpoint
CREATE INDEX "recipients_status_idx" ON "notification_recipients" USING btree ("status");--> statement-breakpoint
CREATE INDEX "recipients_channel_idx" ON "notification_recipients" USING btree ("channel");--> statement-breakpoint
CREATE INDEX "recipients_job_id_idx" ON "notification_recipients" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "recipients_sent_at_idx" ON "notification_recipients" USING btree ("sent_at");--> statement-breakpoint
CREATE INDEX "recipients_created_at_idx" ON "notification_recipients" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "recipients_notification_user_idx" ON "notification_recipients" USING btree ("notification_id","user_id");--> statement-breakpoint
CREATE INDEX "recipients_status_channel_idx" ON "notification_recipients" USING btree ("status","channel");--> statement-breakpoint
CREATE INDEX "recipients_notification_channel_idx" ON "notification_recipients" USING btree ("notification_id","channel");--> statement-breakpoint
CREATE INDEX "recipients_user_channel_idx" ON "notification_recipients" USING btree ("user_id","channel");--> statement-breakpoint
CREATE UNIQUE INDEX "recipients_notification_channel_unique" ON "notification_recipients" USING btree ("notification_id","user_id","email","discord_user_id","channel");--> statement-breakpoint
CREATE INDEX "notifications_type_idx" ON "notifications" USING btree ("type");--> statement-breakpoint
CREATE INDEX "notifications_triggered_by_user_id_idx" ON "notifications" USING btree ("triggered_by_user_id");--> statement-breakpoint
CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");