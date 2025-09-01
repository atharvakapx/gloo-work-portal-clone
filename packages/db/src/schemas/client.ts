import type { ClientTypeValue } from "@gloo-work-portal/types/db";
import { sql } from "drizzle-orm";
import { boolean, index, pgTable, text } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const clientTable = pgTable(
    "clients",
    {
        id: getTableIdColumnType("CLIENT"),
        ...getTableTrackingColumns(),
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),
        type: text("type").notNull().$type<ClientTypeValue>(),
        name: text("name").notNull(),
        description: text("description"),
        isActive: boolean("is_active").notNull().default(true),
        address: text("address"),
        phone: text("phone"),
        email: text("email"),
        website: text("website"),
        notes: text("notes"),
    },
    (table) => [
        index("name_search_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.name})`
        ),
    ]
);
