CREATE TABLE "project_access_departments" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"project_id" text NOT NULL,
	"department_id" text NOT NULL,
	"b_hours" numeric(5, 2) DEFAULT '0',
	"nb_hours" numeric(5, 2) DEFAULT '0',
	CONSTRAINT "project_access_departments_pk" PRIMARY KEY("project_id","department_id")
);
--> statement-breakpoint
ALTER TABLE "project_access_departments" ADD CONSTRAINT "project_access_departments_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_access_departments" ADD CONSTRAINT "project_access_departments_department_id_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE no action ON UPDATE no action;