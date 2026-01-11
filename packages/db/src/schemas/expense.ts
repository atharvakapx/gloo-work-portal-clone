import type { ExpenseTypeValue } from "@gloo-work-portal/types/db";
import {
    boolean,
    date,
    numeric,
    pgTable,
    text,
    timestamp,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { projectTable } from "./project";
import { uploadTable } from "./upload";

// * staff expense -- staff can't change the payment date (it should be next monday)
// * project and misc expense -- we have to input payment date (can't be today and past)

export const expenseTable = pgTable("expenses", {
    id: getTableIdColumnType("EXPENSE"),
    ...getTableTrackingColumns(),
    submittedBy: text("submitted_by")
        .notNull()
        .references(() => users.id),
    type: text("type").notNull().$type<ExpenseTypeValue>(),
    totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
    paymentDate: date("payment_date").notNull(),
    projectId: text("project_id").references(() => projectTable.id),
    description: text("description"),
    isPaid: boolean("is_paid").notNull().default(false),
    paidOn: timestamp("paid_on", { withTimezone: true }),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedBy: text("deleted_by").references(() => users.id),
});

export const expenseItemsTable = pgTable("expense_items", {
    id: getTableIdColumnType("EXPENSE_ITEM"),
    ...getTableTrackingColumns(),
    expenseId: text("expense_id")
        .notNull()
        .references(() => expenseTable.id),
    fileId: text("file_id")
        .notNull()
        .references(() => uploadTable.id),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    description: text("description").notNull(),
    includeGst: boolean("include_gst").notNull().default(false),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedBy: text("deleted_by").references(() => users.id),
});
