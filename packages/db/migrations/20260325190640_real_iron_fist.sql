CREATE TABLE "team_rule_sections" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"title" text DEFAULT '',
	"tab_title" text NOT NULL,
	"slug" text NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_by" text NOT NULL,
	"updated_by" text,
	"is_deleted" boolean DEFAULT false NOT NULL,
	"deleted_by" text
);
--> statement-breakpoint
ALTER TABLE "team_rule_sections" ADD CONSTRAINT "team_rule_sections_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_rule_sections" ADD CONSTRAINT "team_rule_sections_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_rule_sections" ADD CONSTRAINT "team_rule_sections_deleted_by_users_id_fk" FOREIGN KEY ("deleted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "team_rule_sections_slug_idx" ON "team_rule_sections" USING btree ("slug") WHERE is_deleted = false;