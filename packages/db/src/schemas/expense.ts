import type { ExpenseTypeValue } from "@gloo-work-portal/types/db";
import { boolean, date, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { projectTable } from "./project";
import { uploadTable } from "./upload";

export const expenseTable = pgTable("expenses", {
    id: getTableIdColumnType("EXPENSE"),
    ...getTableTrackingColumns(),
    submittedBy: text("submitted_by")
        .notNull()
        .references(() => users.id),
    type: text("type").notNull().$type<ExpenseTypeValue>(),
    paymentDate: date("payment_date").notNull(),
    includeGst: boolean("include_gst").notNull().default(false),
    projectId: text("project_id").references(() => projectTable.id),
    description: text("description"),
    isPaid: boolean("is_paid").notNull().default(false),
    paidOn: timestamp("paid_on", { withTimezone: true }),
});

export const expenseFileTable = pgTable(
    "expense_files",
    {
        ...getTableTrackingColumns(),
        expenseId: text("expense_id")
            .notNull()
            .references(() => expenseTable.id),
        fileId: text("file_id")
            .notNull()
            .references(() => uploadTable.id),
    },
    (table) => [
        primaryKey({
            columns: [table.expenseId, table.fileId],
            name: "expense_file_pk",
        }),
    ]
);
