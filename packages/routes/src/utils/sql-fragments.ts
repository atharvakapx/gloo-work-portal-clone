import {
    projectAccessTable,
    timeEntryTable,
} from "@gloo-work-portal/db/schemas";
import { sql } from "drizzle-orm";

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
