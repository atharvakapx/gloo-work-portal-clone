import { PROJECT_TYPE } from "@gloo-work-portal/constants/db";
import type {
    ProjectAccessTypeValue,
    ProjectStatusValue,
    ProjectTypeValue,
} from "@gloo-work-portal/types/db";
import { sql } from "drizzle-orm";
import {
    boolean,
    date,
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
import { departmentTable } from "./department";
import { uploadTable } from "./upload";

export const projectTable = pgTable(
    "projects",
    {
        id: getTableIdColumnType("PROJECT"),
        ...getTableTrackingColumns(),
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),
        clientId: text("client_id")
            .notNull()
            .references(() => clientTable.id),
        title: text("title").notNull(),
        description: text("description"),
        startDate: date("start_date").notNull(),
        endDate: date("end_date"),
        status: text("status")
            .notNull()
            .$type<ProjectStatusValue>()
            .default("active"),
        type: text("type")
            .notNull()
            .$type<ProjectTypeValue>()
            .default(PROJECT_TYPE.PROJECT),
        additionalLinks: jsonb("additional_links")
            .default([])
            .$type<{ description: string; link: string }[]>(),
        isDeleted: boolean("is_deleted").notNull().default(false),
    },
    (table) => [
        index("project_title_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.title})`
        ),
    ]
);

export const projectAccessTable = pgTable(
    "project_access",
    {
        ...getTableTrackingColumns(),
        projectId: text("project_id")
            .notNull()
            .references(() => projectTable.id),
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
        accessType: text("access_type")
            .notNull()
            .$type<ProjectAccessTypeValue>(),
        bHours: numeric("b_hours", { precision: 5, scale: 2 }).default("0"),
        nbHours: numeric("nb_hours", { precision: 5, scale: 2 }).default("0"),
    },
    (table) => [
        primaryKey({
            columns: [table.projectId, table.userId],
            name: "project_access_pk",
        }),
    ]
);

export const projectAccessDepartmentTable = pgTable(
    "project_access_departments",
    {
        ...getTableTrackingColumns(),
        projectId: text("project_id")
            .notNull()
            .references(() => projectTable.id),
        departmentId: text("department_id")
            .notNull()
            .references(() => departmentTable.id),
        bHours: numeric("b_hours", { precision: 5, scale: 2 }).default("0"),
        nbHours: numeric("nb_hours", { precision: 5, scale: 2 }).default("0"),
    },
    (table) => [
        primaryKey({
            columns: [table.projectId, table.departmentId],
            name: "project_access_departments_pk",
        }),
    ]
);

export const projectSubmissionTable = pgTable("project_submissions", {
    id: getTableIdColumnType("PROJECT_SUBMISSION"),
    ...getTableTrackingColumns(),
    projectId: text("project_id")
        .notNull()
        .references(() => projectTable.id),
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

export const projectSubmissionFilesTable = pgTable(
    "project_submission_files",
    {
        projectSubmissionId: text("project_submission_id")
            .notNull()
            .references(() => projectSubmissionTable.id),
        fileId: text("file_id")
            .references(() => uploadTable.id)
            .notNull(),
    },
    (table) => [
        primaryKey({
            columns: [table.projectSubmissionId, table.fileId],
            name: "project_submission_files_pk",
        }),
    ]
);
