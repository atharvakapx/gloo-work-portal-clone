import {
    LEAVE_APPLICATION_STATUS,
    SUPPORTED_COUNTRIES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    blockOutDateTable,
    leaveApplicationTable,
    leaveSettingsTable,
    publicHolidayTable,
} from "@gloo-work-portal/db/schemas";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { isWeekend } from "./utils";

function resolveCountryCode(country: string): string {
    if (country in SUPPORTED_COUNTRIES) return country;

    const entry = Object.entries(SUPPORTED_COUNTRIES).find(
        ([, name]) => name.toLowerCase() === country.toLowerCase()
    );

    return entry?.[0] ?? country;
}

export async function calculateLeaveDays(
    startDate: string,
    endDate: string,
    isHalfDay: boolean,
    country?: string
): Promise<number> {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const year = start.getFullYear();

    const resolvedCountry = country ? resolveCountryCode(country) : undefined;

    const holidays = await db
        .select({ date: publicHolidayTable.date })
        .from(publicHolidayTable)
        .where(
            and(
                eq(publicHolidayTable.year, year),
                resolvedCountry
                    ? eq(publicHolidayTable.country, resolvedCountry)
                    : undefined
            )
        );

    const holidayDates = new Set(
        holidays.map((h) => new Date(h.date).toDateString())
    );

    let count = 0;
    const current = new Date(start);

    while (current <= end) {
        if (!isWeekend(current) && !holidayDates.has(current.toDateString())) {
            count++;
        }
        current.setDate(current.getDate() + 1);
    }

    if (isHalfDay && count > 0) {
        count = count * 0.5;
    }

    return count;
}

export async function checkBlockOutDates(
    startDate: string,
    endDate: string
): Promise<{ isBlocked: boolean; blockOutDate?: { reason: string } }> {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const blockOutDates = await db
        .select({
            startDate: blockOutDateTable.startDate,
            endDate: blockOutDateTable.endDate,
            reason: blockOutDateTable.reason,
        })
        .from(blockOutDateTable)
        .where(eq(blockOutDateTable.appliesToAll, true));

    for (const blockOut of blockOutDates) {
        const blockStart = new Date(blockOut.startDate);
        const blockEnd = new Date(blockOut.endDate);

        if (start <= blockEnd && end >= blockStart) {
            return {
                isBlocked: true,
                blockOutDate: { reason: blockOut.reason },
            };
        }
    }

    return { isBlocked: false };
}

export async function checkConcurrentLeaveLimit(
    startDate: string,
    endDate: string,
    excludeApplicationId?: string
): Promise<{ isExceeded: boolean; maxLimit: number; currentCount: number }> {
    const [settings] = await db
        .select({ maxConcurrentLeaves: leaveSettingsTable.maxConcurrentLeaves })
        .from(leaveSettingsTable)
        .limit(1);

    const maxLimit = settings?.maxConcurrentLeaves ?? 3;

    const start = new Date(startDate);
    const end = new Date(endDate);
    let maxConcurrent = 0;
    const current = new Date(start);

    while (current <= end) {
        if (!isWeekend(current)) {
            const dateStr = current.toISOString().split("T")[0];

            const conditions = [
                eq(
                    leaveApplicationTable.status,
                    LEAVE_APPLICATION_STATUS.APPROVED
                ),
                lte(leaveApplicationTable.startDate, dateStr),
                gte(leaveApplicationTable.endDate, dateStr),
            ];

            if (excludeApplicationId) {
                conditions.push(
                    sql`${leaveApplicationTable.id} != ${excludeApplicationId}`
                );
            }

            const [result] = await db
                .select({ count: sql<number>`count(*)` })
                .from(leaveApplicationTable)
                .where(and(...conditions));
            const count = Number(result?.count ?? 0);

            if (count > maxConcurrent) {
                maxConcurrent = count;
            }
        }
        current.setDate(current.getDate() + 1);
    }

    return {
        isExceeded: maxConcurrent >= maxLimit,
        maxLimit,
        currentCount: maxConcurrent,
    };
}
