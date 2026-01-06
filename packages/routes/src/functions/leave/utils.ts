import { leaveApplicationTable, users } from "@gloo-work-portal/db/schemas";
import { alias } from "drizzle-orm/pg-core";

export function isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6;
}

export type UserAlias = ReturnType<typeof alias<typeof users, string>>;

export function getLeaveApplicationSelect(
    userAlias: UserAlias,
    appliedByAlias: UserAlias,
    approvedByAlias: UserAlias,
    declinedByAlias: UserAlias,
    cancelledByAlias: UserAlias
) {
    return {
        id: leaveApplicationTable.id,
        user: {
            id: userAlias.id,
            name: userAlias.name,
        },
        appliedBy: {
            id: appliedByAlias.id,
            name: appliedByAlias.name,
        },
        leaveType: leaveApplicationTable.leaveType,
        status: leaveApplicationTable.status,
        startDate: leaveApplicationTable.startDate,
        endDate: leaveApplicationTable.endDate,
        startTime: leaveApplicationTable.startTime,
        endTime: leaveApplicationTable.endTime,
        isHalfDay: leaveApplicationTable.isHalfDay,
        halfDayPeriod: leaveApplicationTable.halfDayPeriod,
        reason: leaveApplicationTable.reason,
        othersDescription: leaveApplicationTable.othersDescription,
        totalDays: leaveApplicationTable.totalDays,
        totalHours: leaveApplicationTable.totalHours,
        approvedBy: {
            id: approvedByAlias.id,
            name: approvedByAlias.name,
        },
        approvedAt: leaveApplicationTable.approvedAt,
        declinedBy: {
            id: declinedByAlias.id,
            name: declinedByAlias.name,
        },
        declinedAt: leaveApplicationTable.declinedAt,
        declineReason: leaveApplicationTable.declineReason,
        cancelledBy: {
            id: cancelledByAlias.id,
            name: cancelledByAlias.name,
        },
        cancelledAt: leaveApplicationTable.cancelledAt,
        year: leaveApplicationTable.year,
        createdAt: leaveApplicationTable.createdAt,
    };
}
