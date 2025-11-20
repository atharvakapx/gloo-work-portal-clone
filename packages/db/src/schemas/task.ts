import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import type { TaskStatusValue } from "@gloo-work-portal/types/db";
import { sql } from "drizzle-orm";
import {
    boolean,
    date,
    foreignKey,
    index,
    jsonb,
    pgTable,
    primaryKey,
    text,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { projectTable } from "./project";

export const taskTable = pgTable(
    "tasks",
    {
        id: getTableIdColumnType("PROJECT_TASK"),
        ...getTableTrackingColumns(),
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),
        projectId: text("project_id")
            .notNull()
            .references(() => projectTable.id),
        parentTaskId: text("parent_task_id"),

        title: text("title").notNull(),
        description: text("description"),
        isUrgent: boolean("is_urgent").default(false),
        startDate: date("start_date").notNull(),
        dueDate: date("due_date"),
        status: text("status")
            .notNull()
            .$type<TaskStatusValue>()
            .default(TASK_STATUS.NEW),
        additionalLinks: jsonb("additional_links")
            .default([])
            .$type<{ description: string; link: string }[]>(),
        isDeleted: boolean("is_deleted").notNull().default(false),
    },
    (table) => [
        index("task_title_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.title})`
        ),

        // self-reference
        foreignKey({
            columns: [table.parentTaskId],
            foreignColumns: [table.id],
            name: "tasks_parent_fk",
        }),
    ]
);

export const taskAssigneeTable = pgTable(
    "task_assignees",
    {
        ...getTableTrackingColumns(),
        taskId: text("task_id")
            .notNull()
            .references(() => taskTable.id),
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
    },
    (table) => [
        primaryKey({
            columns: [table.taskId, table.userId],
            name: "task_assignee_pk",
        }),
    ]
);
