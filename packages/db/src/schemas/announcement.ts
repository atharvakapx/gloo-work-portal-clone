import {
    boolean,
    index,
    pgTable,
    primaryKey,
    text,
    timestamp,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const announcementTable = pgTable(
    "announcements",
    {
        id: getTableIdColumnType("ANNOUNCEMENT"),
        ...getTableTrackingColumns(),
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),
        title: text("title").notNull(),
        content: text("content").notNull(),
        isDeleted: boolean("is_deleted").notNull().default(false),
        deletedAt: timestamp("deleted_at"),
        deletedBy: text("deleted_by").references(() => users.id),
    },
    (table) => [
        index("announcement_active_idx").on(table.isDeleted, table.createdAt),
    ]
);

export const announcementReadReceiptTable = pgTable(
    "announcement_read_receipts",
    {
        ...getTableTrackingColumns(),
        announcementId: text("announcement_id")
            .notNull()
            .references(() => announcementTable.id, { onDelete: "cascade" }),
        userId: text("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        ackedAt: timestamp("acked_at").defaultNow().notNull(),
    },
    (table) => [
        primaryKey({
            columns: [table.announcementId, table.userId],
            name: "announcement_read_receipt_pk",
        }),
        index("announcement_read_receipt_user_idx").on(table.userId),
    ]
);
