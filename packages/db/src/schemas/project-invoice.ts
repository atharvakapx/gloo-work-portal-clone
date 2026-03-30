import { INVOICE_STATUS } from "@gloo-work-portal/constants/db";
import type { InvoiceStatusValue } from "@gloo-work-portal/types/db";
import { date, numeric, pgTable, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { projectTable } from "./project";
import { uploadTable } from "./upload";

export const projectInvoiceTable = pgTable("project_invoices", {
    id: getTableIdColumnType("PROJECT_INVOICE"),
    ...getTableTrackingColumns(),
    projectId: text("project_id")
        .notNull()
        .references(() => projectTable.id),
    invoiceDate: date("invoice_date").notNull(),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    fileId: text("file_id").references(() => uploadTable.id),
    status: text("status")
        .$type<InvoiceStatusValue>()
        .notNull()
        .default(INVOICE_STATUS.NEW),
});
