import { sql } from "drizzle-orm";
import { boolean, index, numeric, pgTable, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const serviceTable = pgTable(
    "services",
    {
        id: getTableIdColumnType("SERVICE"),
        ...getTableTrackingColumns(),

        // relations
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),
        assignedTo: text("assigned_to")
            .notNull()
            .references(() => users.id),
        categoryId: text("category_id")
            .notNull()
            .references(() => serviceCategoryTable.id),

        // core fields
        name: text("name").notNull(),
        description: text("description"),

        // hours tracking
        sHours: numeric("s_hours", { precision: 5, scale: 2 }).notNull(),
        nsHours: numeric("ns_hours", { precision: 5, scale: 2 }).notNull(),

        // costing
        baseCost: numeric("base_cost", { precision: 10, scale: 2 }),
        agencyCost: numeric("agency_cost", { precision: 10, scale: 2 }),

        // status
        isDeleted: boolean("is_deleted").notNull().default(false),
    },
    (table) => [
        index("service_name_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.name})`
        ),
    ]
);

export const serviceCategoryTable = pgTable(
    "service_categories",
    {
        id: getTableIdColumnType("SERVICE_CATEGORY"),
        ...getTableTrackingColumns(),
        name: text("name").notNull(),
        description: text("description"),
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),
        isDeleted: boolean("is_deleted").notNull().default(false),
    },
    (table) => [
        index("service_category_name_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.name})`
        ),
    ]
);
