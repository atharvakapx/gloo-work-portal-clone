ALTER TABLE "project_access" RENAME COLUMN "no_of_hours" TO "s_hours";--> statement-breakpoint
ALTER TABLE "project_access" ADD COLUMN "ns_hours" numeric(5, 2) DEFAULT '0';