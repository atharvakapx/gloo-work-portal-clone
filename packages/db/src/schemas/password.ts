import type { PasswordAccessTypeValue } from "@gloo-work-portal/types/db";
import {
    boolean,
    pgTable,
    primaryKey,
    text,
    varchar,
} from "drizzle-orm/pg-core";
import { passwordCategoryTable } from ".";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

// * shared to all -- means everyone can view the password, only creator and admin can edit, no one can delete except super admin
// * shared to users - means only the users can view the password, only creator and admin can edit, no one can delete except super admin
// * email notification - link, createdBy, name of password
// * update shared_to_all password access on new user addition or deletion

export const passwordTable = pgTable("passwords", {
    id: getTableIdColumnType("PASSWORD"),
    ...getTableTrackingColumns(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    name: varchar("name", { length: 50 }).notNull(),
    accessType: text("access_type")
        .notNull()
        .$type<PasswordAccessTypeValue>()
        .default("shared_to_all"),
    url: text("url").notNull(),
    username: text("username").notNull(),
    password: text("password"),
    isPasswordRequired: boolean("is_password_required").default(true).notNull(),
    isDeleted: boolean("is_deleted").default(false).notNull(),
    twoFactor: text("two_factor"),
    twoFactorDetails: text("two_factor_details"),
    additionalNote: text("additional_note"),
    category: text("category").references(() => passwordCategoryTable.name, {
        onDelete: "set null",
    }),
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
