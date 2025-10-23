import { boolean, pgTable, text } from "drizzle-orm/pg-core";
import { getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const passwordCategoryTable = pgTable("password_categories", {
    ...getTableTrackingColumns(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    name: text("name").primaryKey().notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
});
