import { LEAD_CLASSIFICATION } from "@gloo-work-portal/constants/db";
import type {
    LeadClassificationValue,
    LeadStatusValue,
    LeadTypeValue,
} from "@gloo-work-portal/types/db";
import {
    boolean,
    date,
    jsonb,
    numeric,
    pgTable,
    smallint,
    text,
    timestamp,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { uploadTable } from "./upload";

// * QUOTATION -- yell
// * PITCH -- intent
// * TENDER -- wisp

export const leadTable = pgTable("leads", {
    id: getTableIdColumnType("LEAD"),
    ...getTableTrackingColumns(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    ownerId: text("owner_id").references(() => users.id),
    status: text("status").notNull().$type<LeadStatusValue>().default("new"),
    projectName: text("project_name"),
    companyName: text("company_name").notNull(),
    companyUrl: text("company_url"),
    contactName: text("contact_name").notNull(),
    contactEmail: text("contact_email"),
    classification: text("classification")
        .notNull()
        .$type<LeadClassificationValue>()
        .default(LEAD_CLASSIFICATION.PROJECT),
    type: text("type").notNull().$type<LeadTypeValue>(),
    confidence: smallint("confidence")
        .notNull()
        .default(50)
        .$type<25 | 50 | 75 | 100>(),
    estimatedValue: numeric("estimated_value", {
        precision: 10,
        scale: 2,
    }),
    estimatedCost: numeric("estimated_cost", {
        precision: 10,
        scale: 2,
    }),
    estimatedCostFileId: text("estimated_cost_file_id").references(
        () => uploadTable.id
    ),
    estimatedCloseDate: date("estimated_close_date").notNull(),
    wonAt: timestamp("won_at"),
    additionalLinks: jsonb("additional_links")
        .default([])
        .$type<{ description: string; link: string }[]>(),
    isDeleted: boolean("is_deleted").notNull().default(false),
});

export const leadLogsTable = pgTable("lead_logs", {
    id: getTableIdColumnType("LEAD_LOG"),
    ...getTableTrackingColumns(),
    leadId: text("lead_id")
        .notNull()
        .references(() => leadTable.id),
    statusFrom: text("status_from").notNull().$type<LeadStatusValue>(),
    statusTo: text("status_to").notNull().$type<LeadStatusValue>(),
    changedBy: text("changed_by")
        .notNull()
        .references(() => users.id),
});
