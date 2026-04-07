import { sql } from "drizzle-orm";
import {
    boolean,
    foreignKey,
    index,
    jsonb,
    numeric,
    pgTable,
    primaryKey,
    text,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { clientTable } from "./client";
import { taskTable } from "./task";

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

export const taskTemplateSubtaskTable = pgTable(
    "task_template_subtasks",
    {
        ...getTableTrackingColumns(),
        templateId: text("template_id")
            .notNull()
            .references(() => taskTemplateTable.id),
        taskId: text("task_id")
            .notNull()
            .references(() => taskTable.id),
    },
    (table) => [
        primaryKey({
            columns: [table.templateId, table.taskId],
            name: "task_template_subtask_pk",
        }),
    ]
);
