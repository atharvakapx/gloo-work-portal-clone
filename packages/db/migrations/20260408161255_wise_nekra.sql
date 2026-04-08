CREATE TABLE "task_template_subtask_assignees" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"subtask_id" text NOT NULL,
	"user_id" text NOT NULL,
	CONSTRAINT "task_template_subtask_assignee_pk" PRIMARY KEY("subtask_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "task_template_subtasks" DROP CONSTRAINT "task_template_subtasks_task_id_tasks_id_fk";
--> statement-breakpoint
ALTER TABLE "task_template_subtasks" DROP CONSTRAINT "task_template_subtask_pk";--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "id" text PRIMARY KEY NOT NULL;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "title" text NOT NULL;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "is_urgent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "is_billable" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "start_date" date;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "due_date" date;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "start_time" time;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "end_time" time;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "estimated_hours" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "additional_links" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD COLUMN "is_deleted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "task_template_subtask_assignees" ADD CONSTRAINT "task_template_subtask_assignees_subtask_id_task_template_subtasks_id_fk" FOREIGN KEY ("subtask_id") REFERENCES "public"."task_template_subtasks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_template_subtask_assignees" ADD CONSTRAINT "task_template_subtask_assignees_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" DROP COLUMN "task_id";