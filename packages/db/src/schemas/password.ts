import type { PasswordCategoryValue } from "@gloo-work-portal/types/db";
import { pgTable, primaryKey, text, varchar } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const passwordTable = pgTable("passwords", {
    id: getTableIdColumnType("PASSWORD"),
    ...getTableTrackingColumns(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    name: varchar("name", { length: 50 }).notNull(),
    category: varchar("category", { length: 20 }).notNull().$type<PasswordCategoryValue>(),
    url: text("url").notNull(),
    username: text("username").notNull(),
    password: text("password").notNull(),
    twoFactor: text("two_factor"),
    twoFactorDetails: text("two_factor_details"),
});

export const passwordAccessTable = pgTable(
    "password_access",
    {
        ...getTableTrackingColumns(),
        passwordId: text("password_id")
            .notNull()
            .references(() => passwordTable.id),
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
    },
    (table) => [
        primaryKey({
            columns: [table.passwordId, table.userId],
            name: "password_access_pk",
        }),
    ]
);
