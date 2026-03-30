import type {
    BillingStatusValue,
    CampaignLogTypeValue,
    CampaignStatusValue,
    PoofProfitTypeValue,
} from "@gloo-work-portal/types/db";
import {
    boolean,
    date,
    jsonb,
    numeric,
    pgTable,
    primaryKey,
    text,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { clientTable } from "./client";
import { projectTable } from "./project";
import { uploadTable } from "./upload";

export const campaignTable = pgTable("campaigns", {
    id: getTableIdColumnType("CAMPAIGN"),
    ...getTableTrackingColumns(),
    createdBy: text("created_by").references(() => users.id),
    clientId: text("client_id")
        .notNull()
        .references(() => clientTable.id),
    projectId: text("project_id")
        .notNull()
        .references(() => projectTable.id),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    billedAmount: numeric("billed_amount", {
        precision: 10,
        scale: 2,
    }).notNull(),
    billingStatus: text("billing_status")
        .notNull()
        .$type<BillingStatusValue>()
        .default("unbilled"),
    poofProfitType: text("poof_profit_type")
        .notNull()
        .$type<PoofProfitTypeValue>(),
    poofProfitAmount: numeric("poof_profit_amount", {
        precision: 10,
        scale: 2,
    }).notNull(),
    status: text("status")
        .notNull()
        .$type<CampaignStatusValue>()
        .default("pending"),
    spentAmount: numeric("spent_amount", { precision: 10, scale: 2 })
        .notNull()
        .default("0"),
    additionalLinks: jsonb("additional_links")
        .default([])
        .$type<{ description: string; link: string }[]>(),
    isDeleted: boolean("is_deleted").notNull().default(false),
});

export const campaignFileTable = pgTable(
    "campaign_files",
    {
        ...getTableTrackingColumns(),
        campaignId: text("campaign_id")
            .notNull()
            .references(() => campaignTable.id),
        fileId: text("file_id")
            .notNull()
            .references(() => uploadTable.id),
    },
    (table) => [
        primaryKey({
            columns: [table.campaignId, table.fileId],
            name: "campaign_file_pk",
        }),
    ]
);

export const campaignLogsTable = pgTable("campaign_logs", {
    id: getTableIdColumnType("CAMPAIGN_LOG"),
    ...getTableTrackingColumns(),
    campaignId: text("campaign_id")
        .notNull()
        .references(() => campaignTable.id),
    type: text("type").notNull().$type<CampaignLogTypeValue>(),
    statusFrom: text("status_from").$type<CampaignStatusValue>(),
    statusTo: text("status_to").$type<CampaignStatusValue>(),
    spentAmountFrom: numeric("spent_amount_from", {
        precision: 10,
        scale: 2,
    }),
    spentAmountTo: numeric("spent_amount_to", {
        precision: 10,
        scale: 2,
    }),
    changedBy: text("changed_by")
        .notNull()
        .references(() => users.id),
});
