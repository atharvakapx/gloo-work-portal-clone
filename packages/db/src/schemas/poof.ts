import type {
    BillingStatusValue,
    CampaignStatusValue,
    PoofProfitTypeValue,
} from "@gloo-work-portal/types/db";
import { date, numeric, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { clientTable } from "./client";
import { projectTable } from "./project";
import { uploadTable } from "./upload";

export const campaignTable = pgTable("campaigns", {
    id: getTableIdColumnType("CAMPAIGN"),
    ...getTableTrackingColumns(),
    clientId: text("client_id")
        .notNull()
        .references(() => clientTable.id),
    projectId: text("project_id")
        .notNull()
        .references(() => projectTable.id),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    billedAmount: numeric("billed_amount", { precision: 10, scale: 2 }).notNull(),
    billingStatus: text("billing_status").notNull().$type<BillingStatusValue>().default("unbilled"),
    poofProfitType: text("poof_profit_type").notNull().$type<PoofProfitTypeValue>(),
    poofProfitAmount: numeric("poof_profit_amount", { precision: 10, scale: 2 }).notNull(),
    status: text("status").notNull().$type<CampaignStatusValue>().default("pending"),
    spentAmount: numeric("spent_amount", { precision: 10, scale: 2 }).notNull().default("0"),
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
    (table) => [primaryKey({ columns: [table.campaignId, table.fileId], name: "campaign_file_pk" })]
);
