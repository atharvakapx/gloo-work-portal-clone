import { LEAVE_APPLICATION_STATUS } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    blockOutDateTable,
    leaveApplicationTable,
    publicHolidayTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { SQL, and, eq, gte, lte, or, sql } from "drizzle-orm";

export async function getTeamLeaveCalendar(
    startDate: string,
    endDate: string,
    country?: string
) {
    const leaves = await db
        .select({
            id: leaveApplicationTable.id,
            user: {
                id: users.id,
                name: users.name,
            },
            leaveType: leaveApplicationTable.leaveType,
            status: leaveApplicationTable.status,
            startDate: leaveApplicationTable.startDate,
            endDate: leaveApplicationTable.endDate,
            isHalfDay: leaveApplicationTable.isHalfDay,
            halfDayPeriod: leaveApplicationTable.halfDayPeriod,
            totalDays: leaveApplicationTable.totalDays,
            year: leaveApplicationTable.year,
            createdAt: leaveApplicationTable.createdAt,
        })
        .from(leaveApplicationTable)
        .innerJoin(users, eq(leaveApplicationTable.userId, users.id))
        .where(
            and(
                or(
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.APPROVED
                    ),
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.PENDING
                    )
                ),
                lte(leaveApplicationTable.startDate, endDate),
                gte(leaveApplicationTable.endDate, startDate)
            )
        );

    const startYear = new Date(startDate).getFullYear();
    const endYear = new Date(endDate).getFullYear();

    const holidayConditions: SQL<unknown>[] = [];
    if (startYear === endYear) {
        holidayConditions.push(eq(publicHolidayTable.year, startYear));
    } else {
        holidayConditions.push(
            or(
                eq(publicHolidayTable.year, startYear),
                eq(publicHolidayTable.year, endYear)
            ) as SQL<unknown>
        );
    }

    if (country) {
        holidayConditions.push(eq(publicHolidayTable.country, country));
    }

    const holidays = await db
        .select({
            id: publicHolidayTable.id,
            name: publicHolidayTable.name,
            date: publicHolidayTable.date,
            country: publicHolidayTable.country,
            year: publicHolidayTable.year,
            createdBy: {
                id: users.id,
                name: users.name,
            },
        })
        .from(publicHolidayTable)
        .innerJoin(users, eq(publicHolidayTable.createdBy, users.id))
        .where(and(...holidayConditions));

    const birthdayUsers = await db
        .select({
            id: users.id,
            name: users.name,
            birthday: users.birthday,
        })
        .from(users)
        .where(
            sql`${users.birthday} IS NOT NULL AND ${users.isDeleted} = false`
        );

    const birthdays = birthdayUsers
        .filter((u) => u.birthday !== null)
        .map((u) => ({
            id: u.id,
            name: u.name,
            birthday: u.birthday as string,
        }));

    const blockOutDates = await db
        .select({
            id: blockOutDateTable.id,
            startDate: blockOutDateTable.startDate,
            endDate: blockOutDateTable.endDate,
            reason: blockOutDateTable.reason,
            appliesToAll: blockOutDateTable.appliesToAll,
            createdBy: {
                id: users.id,
                name: users.name,
            },
        })
        .from(blockOutDateTable)
        .innerJoin(users, eq(blockOutDateTable.createdBy, users.id))
        .where(
            and(
                eq(blockOutDateTable.appliesToAll, true),
                lte(blockOutDateTable.startDate, endDate),
                gte(blockOutDateTable.endDate, startDate)
            )
        );

    return {
        leaves: leaves.map((l) => ({
            ...l,
            appliedBy: l.user,
            startTime: null,
            endTime: null,
            reason: null,
            othersDescription: null,
            totalHours: null,
            approvedBy: null,
            approvedAt: null,
            declinedBy: null,
            declinedAt: null,
            declineReason: null,
            cancelledBy: null,
            cancelledAt: null,
            createdAt: l.createdAt.toISOString(),
            documents: [],
        })),
        holidays,
        birthdays: birthdays
            .filter((b) => b.birthday !== null)
            .map((b) => ({
                id: b.id,
                name: b.name,
                birthday: b.birthday as string,
            })),
        blockOutDates,
    };
}
