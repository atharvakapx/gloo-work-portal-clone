import { sql } from "drizzle-orm";
import {
    boolean,
    date,
    foreignKey,
    index,
    integer,
    jsonb,
    numeric,
    pgTable,
    primaryKey,
    text,
    time,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { clientTable } from "./client";

export const taskTemplateCategoryTable = pgTable(
    "task_template_categories",
    {
        id: getTableIdColumnType("TASK_TEMPLATE_CATEGORY"),
        ...getTableTrackingColumns(),
        name: text("name").notNull(),
        description: text("description"),
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),
        isDeleted: boolean("is_deleted").notNull().default(false),
    },
    (table) => [
        index("task_template_category_name_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.name})`
        ),
    ]
);

export const taskTemplateTable = pgTable(
    "task_templates",
    {
        id: getTableIdColumnType("TASK_TEMPLATE"),
        ...getTableTrackingColumns(),
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),
        categoryId: text("category_id")
            .notNull()
            .references(() => taskTemplateCategoryTable.id),
        clientId: text("client_id").references(() => clientTable.id),
        parentTemplateId: text("parent_template_id"),

        name: text("name").notNull(),
        description: text("description"),
        estimatedHours: numeric("estimated_hours", { precision: 5, scale: 2 }),
        additionalLinks: jsonb("additional_links")
            .default([])
            .$type<{ description: string; link: string }[]>(),
        isDeleted: boolean("is_deleted").notNull().default(false),
    },
    (table) => [
        index("task_template_name_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.name})`
        ),
        foreignKey({
            columns: [table.parentTemplateId],
            foreignColumns: [table.id],
            name: "task_templates_parent_fk",
        }),
    ]
);

export const taskTemplateSubtaskTable = pgTable("task_template_subtasks", {
    id: getTableIdColumnType("TASK_TEMPLATE_SUBTASK"),
    ...getTableTrackingColumns(),
    templateId: text("template_id")
        .notNull()
        .references(() => taskTemplateTable.id),
    title: text("title").notNull(),
    description: text("description"),
    isUrgent: boolean("is_urgent").notNull().default(false),
    isBillable: boolean("is_billable").notNull().default(true),
    startDate: date("start_date"),
    dueDate: date("due_date"),
    startTime: time("start_time"),
    endTime: time("end_time"),
    estimatedHours: numeric("estimated_hours", { precision: 5, scale: 2 }),
    additionalLinks: jsonb("additional_links")
        .default([])
        .$type<{ description: string; link: string }[]>(),
    sortOrder: integer("sort_order").notNull().default(0),
    isDeleted: boolean("is_deleted").notNull().default(false),
});

export const taskTemplateSubtaskAssigneeTable = pgTable(
    "task_template_subtask_assignees",
    {
        ...getTableTrackingColumns(),
        subtaskId: text("subtask_id")
            .notNull()
            .references(() => taskTemplateSubtaskTable.id),
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
    },
    (table) => [
        primaryKey({
            columns: [table.subtaskId, table.userId],
            name: "task_template_subtask_assignee_pk",
        }),
    ]
);

export const taskTemplateAssigneeTable = pgTable(
    "task_template_assignees",
    {
        ...getTableTrackingColumns(),
        templateId: text("template_id")
            .notNull()
            .references(() => taskTemplateTable.id),
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
    },
    (table) => [
        primaryKey({
            columns: [table.templateId, table.userId],
            name: "task_template_assignee_pk",
        }),
    ]
);
