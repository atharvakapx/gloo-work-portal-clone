CREATE TABLE "user_managers" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp,
	"user_id" text NOT NULL,
	"manager_id" text NOT NULL,
	CONSTRAINT "user_managers_user_id_manager_id_pk" PRIMARY KEY("user_id","manager_id")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "available_hours_per_month" smallint DEFAULT 115;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "start_date" date;--> statement-breakpoint
ALTER TABLE "user_managers" ADD CONSTRAINT "user_managers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_managers" ADD CONSTRAINT "user_managers_manager_id_users_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;