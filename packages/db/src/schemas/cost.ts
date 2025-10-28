import type {
    CostTypeValue,
    RenewalTypeValue,
} from "@gloo-work-portal/types/db";
import { boolean, date, numeric, pgTable, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const costTable = pgTable("costs", {
    id: getTableIdColumnType("COST"),
    ...getTableTrackingColumns(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    name: text("name").notNull(),
    description: text("description"),
    type: text("type").notNull().$type<CostTypeValue>(),
    isTotal: boolean("is_total").notNull(),
    renewalType: text("renewal_type").notNull().$type<RenewalTypeValue>(),
    renewalDate: date("renewal_date").notNull(),
    cost: numeric("cost", { precision: 10, scale: 2 }).notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
});
