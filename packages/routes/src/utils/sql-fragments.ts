import { EXCLUDED_COST_DEPARTMENTS } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    departmentTable,
    departmentUserTable,
    projectAccessTable,
    timeEntryTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { and, eq, sql } from "drizzle-orm";

/**
 * SQL CASE expression that calculates the billable portion of time entry hours
 * based on the project's bHours/nbHours ratio.
 *
 * Returns 0 when no billable ratio is configured.
 */
export const billableHoursCase = sql`
    CASE
        WHEN ${projectAccessTable.bHours} IS NOT NULL
            AND (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric)) > 0
        THEN CAST(${timeEntryTable.durationInHours} AS numeric)
            * CAST(${projectAccessTable.bHours} AS numeric)
            / (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric))
        ELSE 0
    END
`;

/**
 * SQL CASE expression that calculates the non-billable portion of time entry hours
 * based on the project's bHours/nbHours ratio.
 *
 * Falls back to the full duration when no billable ratio is configured.
 */
export const nonBillableHoursCase = sql`
    CASE
        WHEN ${projectAccessTable.bHours} IS NOT NULL
            AND (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric)) > 0
        THEN CAST(${timeEntryTable.durationInHours} AS numeric)
            * CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric)
            / (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric))
        ELSE CAST(${timeEntryTable.durationInHours} AS numeric)
    END
`;

/**
 * Count non-deleted users excluding those in the "External Vendor" department.
 * Used for "Per Member" cost calculations and cashflow projections.
 *
 * Uses cast(... as int) so PostgreSQL returns int4 (JS number) instead of
 * bigint (JS string) from node-postgres.
 */
export async function getInternalUserCount(): Promise<number> {
    const [{ usersCount }] = await db
        .select({
            usersCount: sql<number>`cast(count(distinct ${users.id}) as int)`,
        })
        .from(users)
        .where(
            and(
                eq(users.isDeleted, false),
                sql`NOT EXISTS (
                    SELECT 1 FROM ${departmentUserTable}
                    INNER JOIN ${departmentTable} ON ${departmentTable.id} = ${departmentUserTable.departmentId}
                    WHERE ${departmentUserTable.userId} = ${users.id}
                    AND ${departmentTable.name} = ${EXCLUDED_COST_DEPARTMENTS.EXTERNAL_VENDOR}
                )`
            )
        );

    return Number(usersCount);
}
