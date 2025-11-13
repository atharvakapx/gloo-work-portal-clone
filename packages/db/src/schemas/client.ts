import type { ClientTypeValue } from "@gloo-work-portal/types/db";
import { sql } from "drizzle-orm";
import { boolean, index, jsonb, pgTable, text } from "drizzle-orm/pg-core";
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
        description: text("description"),
        isActive: boolean("is_active").notNull().default(true),
        address: text("address"),
        phone: text("phone"),
        organizationName: text("organization_name"),
        website: text("website"),
        notes: text("notes"),
        isDeleted: boolean("is_deleted").notNull().default(false),
        additionalLinks: jsonb("additional_links")
            .default([])
            .$type<{ description: string; link: string }[]>(),
    },
    (table) => [
        index("client_organization_name_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.organizationName})`
        ),
    ]
);

export const clientContactsTable = pgTable(
    "client_contacts",
    {
        ...getTableTrackingColumns(),
        clientId: text("client_id")
            .notNull()
            .references(() => clientTable.id),
        name: text("name").notNull(),
        email: text("email"),
        isPrimary: boolean("is_primary").notNull().default(false),
    },
    (table) => [
        index("client_contact_name_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.name})`
        ),
    ]
);
