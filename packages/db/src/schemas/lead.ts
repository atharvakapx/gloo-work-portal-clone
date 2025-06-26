import type { LeadPriorityValue, LeadStatusValue, LeadTypeValue } from "@gloo-work-portal/types/db";
import { date, numeric, pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { uploadTable } from "./upload";

export const leadTable = pgTable("leads", {
    id: getTableIdColumnType("LEAD"),
    ...getTableTrackingColumns(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    ownerId: text("owner_id").references(() => users.id),
    status: text("status").notNull().$type<LeadStatusValue>().default("new"),
    lastStatusChangeAt: timestamp("last_status_change_at"),
    companyName: text("company_name").notNull(),
    companyUrl: text("company_url"),
    contactName: text("contact_name").notNull(),
    contactEmail: text("contact_email"),
    priority: text("priority").notNull().$type<LeadPriorityValue>(),
    type: text("type").notNull().$type<LeadTypeValue>(),
    confidence: smallint("confidence").notNull().default(50).$type<25 | 50 | 75 | 100>(),
    estimatedValue: numeric("estimated_value", { precision: 10, scale: 2 }).notNull(),
    estimatedCost: numeric("estimated_cost", { precision: 10, scale: 2 }).notNull(),
    estimatedCostFileId: text("estimated_cost_file_id").references(() => uploadTable.id),
    estimatedCloseDate: date("estimated_close_date").notNull(),
});
