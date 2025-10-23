import {
    boolean,
    pgTable,
    smallint,
    text,
    uniqueIndex,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const departmentTable = pgTable("departments", {
    id: getTableIdColumnType("DEPARTMENT"),
    ...getTableTrackingColumns(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    name: text("name").notNull(),
    description: text("description"),
    baseRatePerHour: smallint("base_rate_per_hour"),
    agencyRatePerHour: smallint("agency_rate_per_hour"),
    isDeleted: boolean("is_deleted").notNull().default(false),
});

export const departmentUserTable = pgTable(
    "department_users",
    {
        ...getTableTrackingColumns(),
        departmentId: text("department_id")
            .notNull()
            .references(() => departmentTable.id),
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
    },
    (table) => [
        // * for now we are not allowing a user to be in multiple departments
        uniqueIndex("department_user_unique").on(
            table.departmentId,
            table.userId
        ),
    ]
);
