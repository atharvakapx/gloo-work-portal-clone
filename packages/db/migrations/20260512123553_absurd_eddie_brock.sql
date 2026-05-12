CREATE TYPE "public"."google_calendar_sync_status" AS ENUM('active', 'paused', 'error', 'disconnected');--> statement-breakpoint
CREATE TYPE "public"."google_sync_status" AS ENUM('unsynced', 'pending', 'synced', 'error', 'stale');--> statement-breakpoint
CREATE TABLE "google_calendar_sync" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"user_id" text NOT NULL,
	"calendar_id" text DEFAULT 'primary' NOT NULL,
	"sync_token" text,
	"last_full_sync_at" timestamp,
	"last_incremental_sync_at" timestamp,
	"channel_id" text,
	"channel_resource_id" text,
	"channel_token" text,
	"channel_expires_at" timestamp,
	"webhook_secret" text,
	"status" "google_calendar_sync_status" DEFAULT 'active' NOT NULL,
	"last_error" text,
	"error_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "google_calendar_sync_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "google_scope" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "google_connected_at" timestamp;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "google_email" text;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "google_event_id" text;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "google_calendar_id" text;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "google_etag" text;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "google_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "google_last_pushed_at" timestamp;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "google_last_pulled_at" timestamp;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "google_sync_status" "google_sync_status" DEFAULT 'unsynced' NOT NULL;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "google_sync_error" text;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "cancelled_at" timestamp;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "cancelled_by_source" text;--> statement-breakpoint
ALTER TABLE "google_calendar_sync" ADD CONSTRAINT "google_calendar_sync_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "time_entries_user_google_event_idx" ON "time_entries" USING btree ("user_id","google_event_id");