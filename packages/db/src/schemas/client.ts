import { boolean, pgTable, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const clientTable = pgTable("clients", {
    id: getTableIdColumnType("CLIENT"),
    ...getTableTrackingColumns(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    name: text("name").notNull(),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    address: text("address"),
    phone: text("phone"),
    email: text("email"),
    website: text("website"),
    notes: text("notes"),
});
