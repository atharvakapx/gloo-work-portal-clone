import type { UserTypeValue } from "@gloo-work-portal/types/db";
import { sql } from "drizzle-orm";
import {
    boolean,
    date,
    index,
    pgTable,
    primaryKey,
    smallint,
    text,
    timestamp,
} from "drizzle-orm/pg-core";
import { generateDbId, getTableTrackingColumns } from "../utils";

export const users = pgTable(
    "users",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => generateDbId("USER")),
        name: text("name").notNull(),
        email: text("email").notNull().unique(),
        emailVerified: boolean("email_verified")
            .$defaultFn(() => false)
            .notNull(),
        isDeleted: boolean("is_deleted").notNull().default(false),
        imageId: text("image_id"),
        createdAt: timestamp("created_at")
            .$defaultFn(() => /* @__PURE__ */ new Date())
            .notNull(),
        updatedAt: timestamp("updated_at")
            .$defaultFn(() => /* @__PURE__ */ new Date())
            .notNull(),
        type: text("type").notNull().default("user").$type<UserTypeValue>(),
        description: text("description"),
        role: text("role"),
        title: text("title"),
        phone: text("phone"),
        discordUsername: text("discord_username"),
        country: text("country"),
        baseCostPerHour: smallint("base_cost_per_hour"),
        agencyCostPerHour: smallint("agency_cost_per_hour"),
        startProbationDate: date("start_probation_date"),
        endProbationDate: date("end_probation_date"),
        noOfMonths: smallint("no_of_months"),
        googleAccessToken: text("google_access_token"),
        googleRefreshToken: text("google_refresh_token"),
        googleScope: text("google_scope"),
        googleConnectedAt: timestamp("google_connected_at"),
        googleEmail: text("google_email"),
        birthday: date("birthday"),
        availableHoursPerMonth: smallint("available_hours_per_month").default(
            115
        ),
        startDate: date("start_date"),
    },
    (table) => [
        index("user_name_idx").using(
            "gin",
            sql`to_tsvector('english', ${table.name})`
        ),
    ]
);

export const sessions = pgTable("sessions", {
    id: text("id")
        .primaryKey()
        .$defaultFn(() => generateDbId("SESSION")),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
});

export const accounts = pgTable("accounts", {
    id: text("id")
        .primaryKey()
        .$defaultFn(() => generateDbId("ACCOUNT")),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
});

export const verifications = pgTable("verifications", {
    id: text("id")
        .primaryKey()
        .$defaultFn(() => generateDbId("VERIFICATION")),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").$defaultFn(
        () => /* @__PURE__ */ new Date()
    ),
    updatedAt: timestamp("updated_at").$defaultFn(
        () => /* @__PURE__ */ new Date()
    ),
});

export const userManagerTable = pgTable(
    "user_managers",
    {
        ...getTableTrackingColumns(),
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
        managerId: text("manager_id")
            .notNull()
            .references(() => users.id),
    },
    (table) => [primaryKey({ columns: [table.userId, table.managerId] })]
);
