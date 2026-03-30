CREATE TABLE "block_out_dates" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"reason" text NOT NULL,
	"created_by" text NOT NULL,
	"applies_to_all" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leave_applications" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"user_id" text NOT NULL,
	"applied_by" text NOT NULL,
	"leave_type" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"start_time" time,
	"end_time" time,
	"is_half_day" boolean DEFAULT false NOT NULL,
	"half_day_period" text,
	"reason" text,
	"others_description" text,
	"total_days" numeric(5, 2) NOT NULL,
	"total_hours" numeric(5, 2),
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"declined_by" text,
	"declined_at" timestamp with time zone,
	"decline_reason" text,
	"cancelled_by" text,
	"cancelled_at" timestamp with time zone,
	"year" integer NOT NULL,
	"time_entry_id" text
);
--> statement-breakpoint
CREATE TABLE "leave_balance_adjustments" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"leave_balance_id" text NOT NULL,
	"adjustment_type" text NOT NULL,
	"days" numeric(5, 2) NOT NULL,
	"leave_type" text NOT NULL,
	"reason" text NOT NULL,
	"adjusted_by" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leave_balances" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"user_id" text NOT NULL,
	"year" integer NOT NULL,
	"annual_quota" numeric(5, 2) DEFAULT '14' NOT NULL,
	"medical_quota" numeric(5, 2) DEFAULT '14' NOT NULL,
	"childcare_quota" numeric(5, 2) DEFAULT '6' NOT NULL,
	"compassionate_quota" numeric(5, 2) DEFAULT '3' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leave_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"leave_application_id" text NOT NULL,
	"upload_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leave_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"max_concurrent_leaves" integer DEFAULT 3 NOT NULL,
	"updated_by" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "off_in_lieu" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"user_id" text NOT NULL,
	"granted_by" text NOT NULL,
	"date" date NOT NULL,
	"hours" numeric(5, 2) NOT NULL,
	"reason" text NOT NULL,
	"is_used" boolean DEFAULT false NOT NULL,
	"used_in_leave_application_id" text,
	"year" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "public_holidays" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"name" text NOT NULL,
	"date" date NOT NULL,
	"country" text NOT NULL,
	"year" integer NOT NULL,
	"created_by" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "birthday" date;--> statement-breakpoint
ALTER TABLE "block_out_dates" ADD CONSTRAINT "block_out_dates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_applications" ADD CONSTRAINT "leave_applications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_applications" ADD CONSTRAINT "leave_applications_applied_by_users_id_fk" FOREIGN KEY ("applied_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_applications" ADD CONSTRAINT "leave_applications_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_applications" ADD CONSTRAINT "leave_applications_declined_by_users_id_fk" FOREIGN KEY ("declined_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_applications" ADD CONSTRAINT "leave_applications_cancelled_by_users_id_fk" FOREIGN KEY ("cancelled_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_balance_adjustments" ADD CONSTRAINT "leave_balance_adjustments_leave_balance_id_leave_balances_id_fk" FOREIGN KEY ("leave_balance_id") REFERENCES "public"."leave_balances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_balance_adjustments" ADD CONSTRAINT "leave_balance_adjustments_adjusted_by_users_id_fk" FOREIGN KEY ("adjusted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_balances" ADD CONSTRAINT "leave_balances_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_documents" ADD CONSTRAINT "leave_documents_leave_application_id_leave_applications_id_fk" FOREIGN KEY ("leave_application_id") REFERENCES "public"."leave_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_documents" ADD CONSTRAINT "leave_documents_upload_id_uploads_id_fk" FOREIGN KEY ("upload_id") REFERENCES "public"."uploads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave_settings" ADD CONSTRAINT "leave_settings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "off_in_lieu" ADD CONSTRAINT "off_in_lieu_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "off_in_lieu" ADD CONSTRAINT "off_in_lieu_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "off_in_lieu" ADD CONSTRAINT "off_in_lieu_used_in_leave_application_id_leave_applications_id_fk" FOREIGN KEY ("used_in_leave_application_id") REFERENCES "public"."leave_applications"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "public_holidays" ADD CONSTRAINT "public_holidays_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "leave_balance_user_year_idx" ON "leave_balances" USING btree ("user_id","year");