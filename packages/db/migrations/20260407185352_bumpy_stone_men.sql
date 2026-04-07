CREATE TABLE "task_template_subtasks" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"template_id" text NOT NULL,
	"task_id" text NOT NULL,
	CONSTRAINT "task_template_subtask_pk" PRIMARY KEY("template_id","task_id")
);
--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD CONSTRAINT "task_template_subtasks_template_id_task_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."task_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_template_subtasks" ADD CONSTRAINT "task_template_subtasks_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE no action ON UPDATE no action;