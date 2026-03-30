import { sql } from "drizzle-orm";
import {
    boolean,
    integer,
    pgTable,
    text,
    uniqueIndex,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const teamRuleSectionTable = pgTable(
    "team_rule_sections",
    {
        id: getTableIdColumnType("TEAM_RULE_SECTION"),
        ...getTableTrackingColumns(),
        title: text("title").default(""),
        tabTitle: text("tab_title").notNull(),
        slug: text("slug").notNull(),
        content: text("content").notNull().default(""),
        sortOrder: integer("sort_order").notNull().default(0),
        isPublished: boolean("is_published").notNull().default(true),
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),
        updatedBy: text("updated_by").references(() => users.id),
        isDeleted: boolean("is_deleted").notNull().default(false),
        deletedBy: text("deleted_by").references(() => users.id),
    },
    (table) => [
        uniqueIndex("team_rule_sections_slug_idx")
            .on(table.slug)
            .where(sql`is_deleted = false`),
    ]
);
