CREATE TABLE "task_template_assignees" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"template_id" text NOT NULL,
	"user_id" text NOT NULL,
	CONSTRAINT "task_template_assignee_pk" PRIMARY KEY("template_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "task_template_categories" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"name" text NOT NULL,
	"description" text,
	"created_by" text NOT NULL,
	"is_deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"created_by" text NOT NULL,
	"category_id" text NOT NULL,
	"client_id" text,
	"parent_template_id" text,
	"name" text NOT NULL,
	"description" text,
	"estimated_hours" numeric(5, 2),
	"additional_links" jsonb DEFAULT '[]'::jsonb,
	"is_deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "task_template_assignees" ADD CONSTRAINT "task_template_assignees_template_id_task_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."task_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_template_assignees" ADD CONSTRAINT "task_template_assignees_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_template_categories" ADD CONSTRAINT "task_template_categories_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_templates" ADD CONSTRAINT "task_templates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_templates" ADD CONSTRAINT "task_templates_category_id_task_template_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."task_template_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_templates" ADD CONSTRAINT "task_templates_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_templates" ADD CONSTRAINT "task_templates_parent_fk" FOREIGN KEY ("parent_template_id") REFERENCES "public"."task_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_template_category_name_idx" ON "task_template_categories" USING gin (to_tsvector('english', "name"));--> statement-breakpoint
CREATE INDEX "task_template_name_idx" ON "task_templates" USING gin (to_tsvector('english', "name"));