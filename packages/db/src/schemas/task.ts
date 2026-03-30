import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import type { TaskStatusValue } from "@gloo-work-portal/types/db";
import { sql } from "drizzle-orm";
import {
    boolean,
    date,
    foreignKey,
    index,
    jsonb,
    numeric,
    pgTable,
    primaryKey,
    text,
    time,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { projectTable } from "./project";
import { uploadTable } from "./upload";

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
        isBillable: boolean("is_billable").notNull().default(true),
        startDate: date("start_date").notNull(),
        dueDate: date("due_date"),
        // Scheduling fields for time manager integration
        startTime: time("start_time"),
        endTime: time("end_time"),
        estimatedHours: numeric("estimated_hours", { precision: 5, scale: 2 }),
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

export const taskLogsTable = pgTable("task_logs", {
    id: getTableIdColumnType("TASK_LOG"),
    ...getTableTrackingColumns(),
    taskId: text("task_id")
        .notNull()
        .references(() => taskTable.id),
    statusFrom: text("status_from").notNull().$type<TaskStatusValue>(),
    statusTo: text("status_to").notNull().$type<TaskStatusValue>(),
    changedBy: text("changed_by")
        .notNull()
        .references(() => users.id),
});

export const taskNotesTable = pgTable("task_notes", {
    id: getTableIdColumnType("TASK_NOTE"),
    ...getTableTrackingColumns(),
    taskId: text("task_id")
        .notNull()
        .references(() => taskTable.id),
    content: text("content").notNull(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    isDeleted: boolean("is_deleted").notNull().default(false),
});

export const taskSubmissionTable = pgTable("task_submissions", {
    id: getTableIdColumnType("TASK_SUBMISSION"),
    ...getTableTrackingColumns(),
    taskId: text("task_id")
        .notNull()
        .references(() => taskTable.id),
    submittedBy: text("submitted_by")
        .notNull()
        .references(() => users.id),
    responseBy: text("response_by").references(() => users.id),
    description: text("description"),
    responseDeadline: date("response_deadline"),
    isRead: boolean("is_read").notNull().default(false),
    isAnswered: boolean("is_answered").notNull().default(false),
    additionalLinks: jsonb("additional_links")
        .default([])
        .$type<{ description: string; link: string }[]>(),
});

export const taskSubmissionFilesTable = pgTable(
    "task_submission_files",
    {
        ...getTableTrackingColumns(),
        taskSubmissionId: text("task_submission_id")
            .notNull()
            .references(() => taskSubmissionTable.id),
        fileId: text("file_id")
            .notNull()
            .references(() => uploadTable.id),
    },
    (table) => [
        primaryKey({
            columns: [table.taskSubmissionId, table.fileId],
            name: "task_submission_file_pk",
        }),
    ]
);
