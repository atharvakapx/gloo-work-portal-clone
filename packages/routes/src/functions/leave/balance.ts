import {
    LEAVE_APPLICATION_STATUS,
    LEAVE_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    leaveApplicationTable,
    leaveBalanceAdjustmentTable,
    leaveBalanceTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewLeaveBalance,
    NewLeaveBalanceAdjustment,
} from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type { LeaveTypeValue } from "@gloo-work-portal/types/db";
import type {
    AdjustLeaveBalanceSchema,
    SetAnnualLeaveQuotaSchema,
} from "@gloo-work-portal/validators/leave";
import { and, eq, ilike, inArray, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../../utils/pagination";

export async function getOrCreateLeaveBalance(
    userId: string,
    year: number
): Promise<{ id: string }> {
    const [existing] = await db
        .select({ id: leaveBalanceTable.id })
        .from(leaveBalanceTable)
        .where(
            and(
                eq(leaveBalanceTable.userId, userId),
                eq(leaveBalanceTable.year, year)
            )
        );

    if (existing) {
        return existing;
    }

    const [newBalance] = await db
        .insert(leaveBalanceTable)
        .values({
            userId,
            year,
        } satisfies NewLeaveBalance)
        .returning({ id: leaveBalanceTable.id });

    return newBalance;
}

export async function calculateLeaveBalance(userId: string, year: number) {
    const balance = await getOrCreateLeaveBalance(userId, year);

    const [balanceData] = await db
        .select({
            id: leaveBalanceTable.id,
            annualQuota: leaveBalanceTable.annualQuota,
            medicalQuota: leaveBalanceTable.medicalQuota,
            childcareQuota: leaveBalanceTable.childcareQuota,
            compassionateQuota: leaveBalanceTable.compassionateQuota,
            offInLieuQuota: leaveBalanceTable.offInLieuQuota,
        })
        .from(leaveBalanceTable)
        .where(eq(leaveBalanceTable.id, balance.id));

    const approvedLeaves = await db
        .select({
            leaveType: leaveApplicationTable.leaveType,
            totalDays: leaveApplicationTable.totalDays,
        })
        .from(leaveApplicationTable)
        .where(
            and(
                eq(leaveApplicationTable.userId, userId),
                eq(leaveApplicationTable.year, year),
                eq(
                    leaveApplicationTable.status,
                    LEAVE_APPLICATION_STATUS.APPROVED
                )
            )
        );

    const pendingLeaves = await db
        .select({
            leaveType: leaveApplicationTable.leaveType,
            totalDays: leaveApplicationTable.totalDays,
        })
        .from(leaveApplicationTable)
        .where(
            and(
                eq(leaveApplicationTable.userId, userId),
                eq(leaveApplicationTable.year, year),
                eq(
                    leaveApplicationTable.status,
                    LEAVE_APPLICATION_STATUS.PENDING
                )
            )
        );

    const adjustments = await db
        .select({
            adjustmentType: leaveBalanceAdjustmentTable.adjustmentType,
            days: leaveBalanceAdjustmentTable.days,
            leaveType: leaveBalanceAdjustmentTable.leaveType,
            reason: leaveBalanceAdjustmentTable.reason,
            adjustedBy: {
                id: users.id,
                name: users.name,
            },
            createdAt: leaveBalanceAdjustmentTable.createdAt,
            id: leaveBalanceAdjustmentTable.id,
        })
        .from(leaveBalanceAdjustmentTable)
        .innerJoin(users, eq(leaveBalanceAdjustmentTable.adjustedBy, users.id))
        .where(eq(leaveBalanceAdjustmentTable.leaveBalanceId, balance.id));

    function sumByType(
        leaves: { leaveType: LeaveTypeValue; totalDays: string }[],
        type: LeaveTypeValue
    ): number {
        return leaves
            .filter((l) => l.leaveType === type)
            .reduce((acc, l) => acc + Number(l.totalDays), 0);
    }

    function getAdjustmentTotal(type: LeaveTypeValue): number {
        return adjustments
            .filter((a) => a.leaveType === type)
            .reduce((acc, a) => {
                const days = Number(a.days);
                return a.adjustmentType === "add" ? acc + days : acc - days;
            }, 0);
    }

    const annualQuota =
        Number(balanceData.annualQuota) +
        getAdjustmentTotal(LEAVE_TYPES.ANNUAL);
    const medicalQuota =
        Number(balanceData.medicalQuota) +
        getAdjustmentTotal(LEAVE_TYPES.MEDICAL);
    const childcareQuota =
        Number(balanceData.childcareQuota) +
        getAdjustmentTotal(LEAVE_TYPES.CHILDCARE);
    const compassionateQuota =
        Number(balanceData.compassionateQuota) +
        getAdjustmentTotal(LEAVE_TYPES.COMPASSIONATE);

    const annualUsed = sumByType(approvedLeaves, LEAVE_TYPES.ANNUAL);
    const annualPending = sumByType(pendingLeaves, LEAVE_TYPES.ANNUAL);
    const medicalUsed = sumByType(approvedLeaves, LEAVE_TYPES.MEDICAL);
    const medicalPending = sumByType(pendingLeaves, LEAVE_TYPES.MEDICAL);
    const childcareUsed = sumByType(approvedLeaves, LEAVE_TYPES.CHILDCARE);
    const childcarePending = sumByType(pendingLeaves, LEAVE_TYPES.CHILDCARE);
    const compassionateUsed = sumByType(
        approvedLeaves,
        LEAVE_TYPES.COMPASSIONATE
    );
    const compassionatePending = sumByType(
        pendingLeaves,
        LEAVE_TYPES.COMPASSIONATE
    );

    return {
        id: balance.id,
        userId,
        year,
        annualQuota: annualQuota.toFixed(2),
        medicalQuota: medicalQuota.toFixed(2),
        childcareQuota: childcareQuota.toFixed(2),
        compassionateQuota: compassionateQuota.toFixed(2),
        annualUsed: annualUsed.toFixed(2),
        annualPending: annualPending.toFixed(2),
        annualAvailable: (annualQuota - annualUsed - annualPending).toFixed(2),
        medicalUsed: medicalUsed.toFixed(2),
        medicalPending: medicalPending.toFixed(2),
        medicalAvailable: (medicalQuota - medicalUsed - medicalPending).toFixed(
            2
        ),
        childcareUsed: childcareUsed.toFixed(2),
        childcarePending: childcarePending.toFixed(2),
        childcareAvailable: (
            childcareQuota -
            childcareUsed -
            childcarePending
        ).toFixed(2),
        compassionateUsed: compassionateUsed.toFixed(2),
        compassionatePending: compassionatePending.toFixed(2),
        compassionateAvailable: (
            compassionateQuota -
            compassionateUsed -
            compassionatePending
        ).toFixed(2),
        offInLieuQuota: Number(balanceData.offInLieuQuota).toFixed(2),
        offInLieuUsed: sumByType(
            approvedLeaves,
            LEAVE_TYPES.OFF_IN_LIEU
        ).toFixed(2),
        offInLieuPending: sumByType(
            pendingLeaves,
            LEAVE_TYPES.OFF_IN_LIEU
        ).toFixed(2),
        offInLieuAvailable: (
            Number(balanceData.offInLieuQuota) -
            sumByType(approvedLeaves, LEAVE_TYPES.OFF_IN_LIEU) -
            sumByType(pendingLeaves, LEAVE_TYPES.OFF_IN_LIEU)
        ).toFixed(2),
        adjustments: adjustments.map((a) => ({
            ...a,
            createdAt: a.createdAt.toISOString(),
        })),
    };
}

export async function adjustLeaveBalance(
    data: AdjustLeaveBalanceSchema & { adjustedBy: string }
) {
    const [existingUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, data.userId));

    if (!existingUser) {
        throw new Error("User not found!");
    }

    const year = new Date().getFullYear();
    const balance = await getOrCreateLeaveBalance(data.userId, year);

    const [adjustment] = await db
        .insert(leaveBalanceAdjustmentTable)
        .values({
            leaveBalanceId: balance.id,
            adjustmentType: data.adjustmentType,
            days: data.days.toFixed(2),
            leaveType: data.leaveType,
            reason: data.reason,
            adjustedBy: data.adjustedBy,
        } satisfies NewLeaveBalanceAdjustment)
        .returning({ id: leaveBalanceAdjustmentTable.id });

    return adjustment;
}

export async function setLeaveQuota(
    data: SetAnnualLeaveQuotaSchema & { updatedBy: string }
) {
    const [existingUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, data.userId));

    if (!existingUser) {
        throw new Error("User not found!");
    }

    const year = data.year ?? new Date().getFullYear();

    // Calculate current balance to validate quotas against usage
    const currentBalance = await calculateLeaveBalance(data.userId, year);

    const quotaChecks: {
        label: string;
        newQuota: number;
        used: number;
        pending: number;
    }[] = [
        {
            label: "Annual Leave",
            newQuota: data.annualQuota,
            used: Number(currentBalance.annualUsed),
            pending: Number(currentBalance.annualPending),
        },
    ];

    if (data.medicalQuota !== undefined) {
        quotaChecks.push({
            label: "Medical Leave",
            newQuota: data.medicalQuota,
            used: Number(currentBalance.medicalUsed),
            pending: Number(currentBalance.medicalPending),
        });
    }
    if (data.childcareQuota !== undefined) {
        quotaChecks.push({
            label: "Childcare Leave",
            newQuota: data.childcareQuota,
            used: Number(currentBalance.childcareUsed),
            pending: Number(currentBalance.childcarePending),
        });
    }
    if (data.compassionateQuota !== undefined) {
        quotaChecks.push({
            label: "Compassionate Leave",
            newQuota: data.compassionateQuota,
            used: Number(currentBalance.compassionateUsed),
            pending: Number(currentBalance.compassionatePending),
        });
    }
    if (data.offInLieuQuota !== undefined) {
        quotaChecks.push({
            label: "Off-in-Lieu",
            newQuota: data.offInLieuQuota,
            used: Number(currentBalance.offInLieuUsed),
            pending: Number(currentBalance.offInLieuPending),
        });
    }

    for (const check of quotaChecks) {
        const consumed = check.used + check.pending;
        if (check.newQuota < consumed) {
            throw new Error(
                `${check.label} quota cannot be less than ${consumed.toFixed(2)} (used + pending)`
            );
        }
    }

    const updateData: Partial<NewLeaveBalance> = {
        annualQuota: data.annualQuota.toFixed(2),
    };

    if (data.medicalQuota !== undefined) {
        updateData.medicalQuota = data.medicalQuota.toFixed(2);
    }
    if (data.childcareQuota !== undefined) {
        updateData.childcareQuota = data.childcareQuota.toFixed(2);
    }
    if (data.compassionateQuota !== undefined) {
        updateData.compassionateQuota = data.compassionateQuota.toFixed(2);
    }
    if (data.offInLieuQuota !== undefined) {
        updateData.offInLieuQuota = data.offInLieuQuota.toFixed(2);
    }

    await db
        .update(leaveBalanceTable)
        .set(updateData)
        .where(eq(leaveBalanceTable.id, currentBalance.id));

    return { id: currentBalance.id };
}

export async function getCompanyLeaveSummary(year: number) {
    const [
        [usedResult],
        [pendingResult],
        [quotaResult],
        [annualQuotaResult],
        [annualUsedResult],
        [annualPendingResult],
        oilPerUserRows,
    ] = await Promise.all([
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(leaveApplicationTable.year, year),
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.APPROVED
                    )
                )
            ),
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(leaveApplicationTable.year, year),
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.PENDING
                    )
                )
            ),
        db
            .select({
                total: sql<string>`COALESCE(SUM(
                    CAST(${leaveBalanceTable.annualQuota} AS DECIMAL) +
                    CAST(${leaveBalanceTable.medicalQuota} AS DECIMAL) +
                    CAST(${leaveBalanceTable.childcareQuota} AS DECIMAL) +
                    CAST(${leaveBalanceTable.compassionateQuota} AS DECIMAL)
                ), 0)`,
            })
            .from(leaveBalanceTable)
            .where(eq(leaveBalanceTable.year, year)),
        // Annual leave quota only
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveBalanceTable.annualQuota} AS DECIMAL)), 0)`,
            })
            .from(leaveBalanceTable)
            .where(eq(leaveBalanceTable.year, year)),
        // Annual leave used only
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(leaveApplicationTable.year, year),
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.APPROVED
                    ),
                    eq(leaveApplicationTable.leaveType, LEAVE_TYPES.ANNUAL)
                )
            ),
        // Annual leave pending only
        db
            .select({
                total: sql<string>`COALESCE(SUM(CAST(${leaveApplicationTable.totalDays} AS DECIMAL)), 0)`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(leaveApplicationTable.year, year),
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.PENDING
                    ),
                    eq(leaveApplicationTable.leaveType, LEAVE_TYPES.ANNUAL)
                )
            ),
        // Off-in-lieu: quota per user and used/pending from applications
        // We need per-user granularity to apply Math.max(0, available) per user
        db
            .select({
                userId: leaveBalanceTable.userId,
                oilQuota: leaveBalanceTable.offInLieuQuota,
                oilUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.OFF_IN_LIEU} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
                oilPending: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.OFF_IN_LIEU} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.PENDING} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            })
            .from(leaveBalanceTable)
            .leftJoin(
                leaveApplicationTable,
                and(
                    eq(leaveBalanceTable.userId, leaveApplicationTable.userId),
                    eq(leaveApplicationTable.year, year)
                )
            )
            .where(eq(leaveBalanceTable.year, year))
            .groupBy(
                leaveBalanceTable.userId,
                leaveBalanceTable.offInLieuQuota
            ),
    ]);

    const totalUsedDays = Number(usedResult?.total ?? 0);
    const totalPendingDays = Number(pendingResult?.total ?? 0);
    const totalQuotaDays = Number(quotaResult?.total ?? 0);
    const totalUnusedDays = totalQuotaDays - totalUsedDays - totalPendingDays;

    const totalAnnualQuota = Number(annualQuotaResult?.total ?? 0);
    const totalAnnualUsed = Number(annualUsedResult?.total ?? 0);
    const totalAnnualPending = Number(annualPendingResult?.total ?? 0);

    // Sum available OIL per user (clamped to 0 per user, matching per-user breakdown logic)
    const totalOilAvailable = oilPerUserRows.reduce((sum, row) => {
        const quota = Number(row.oilQuota ?? 0);
        const used = Number(row.oilUsed ?? 0);
        const pending = Number(row.oilPending ?? 0);
        return sum + Math.max(0, quota - used - pending);
    }, 0);

    const teamLeaveBalance =
        totalAnnualQuota +
        totalOilAvailable -
        totalAnnualUsed -
        totalAnnualPending;

    return {
        totalUsedDays: totalUsedDays.toFixed(2),
        totalPendingDays: totalPendingDays.toFixed(2),
        totalUnusedDays: totalUnusedDays.toFixed(2),
        totalQuotaDays: totalQuotaDays.toFixed(2),
        teamLeaveBalance: teamLeaveBalance.toFixed(2),
    };
}

export async function getUserLeaveBreakdown(
    params: ApiParams,
    filters: { year: number; search?: string }
) {
    const { year, search } = filters;

    // Get all users who have a leave balance for this year
    const userConditions = [
        eq(leaveBalanceTable.year, year),
        eq(users.isDeleted, false),
    ];

    if (search) {
        userConditions.push(ilike(users.name, `%${search}%`));
    }

    const userWhere = and(...userConditions);

    // Get total count of users with leave balance
    const [{ count: totalCount }] = await db
        .select({
            count: sql<number>`COUNT(DISTINCT ${leaveBalanceTable.userId})`,
        })
        .from(leaveBalanceTable)
        .innerJoin(users, eq(leaveBalanceTable.userId, users.id))
        .where(userWhere);

    // Get paginated users with leave balances
    const balanceRows = await db
        .select({
            userId: leaveBalanceTable.userId,
            userName: users.name,
            annualQuota: leaveBalanceTable.annualQuota,
            offInLieuQuota: leaveBalanceTable.offInLieuQuota,
        })
        .from(leaveBalanceTable)
        .innerJoin(users, eq(leaveBalanceTable.userId, users.id))
        .where(userWhere)
        .orderBy(users.name)
        .limit(params.limit)
        .offset(params.offset);

    const userIds = balanceRows.map((r) => r.userId);

    if (userIds.length === 0) {
        return {
            users: [],
            ...getPaginationMetadata({
                paginationParams: params,
                totalItemsCount: totalCount,
            }),
        };
    }

    // Get leave application stats per user per type
    const leaveStats = await db
        .select({
            userId: leaveApplicationTable.userId,
            annualUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.ANNUAL} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            annualPending: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.ANNUAL} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.PENDING} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            medicalUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.MEDICAL} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            othersUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} NOT IN (${LEAVE_TYPES.ANNUAL}, ${LEAVE_TYPES.MEDICAL}, ${LEAVE_TYPES.TIME_OFF}, ${LEAVE_TYPES.OFF_IN_LIEU}) AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            timeOffHoursUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.TIME_OFF} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalHours} AS DECIMAL) ELSE 0 END), 0)`,
            oilDaysUsed: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.OFF_IN_LIEU} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.APPROVED} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
            oilDaysPending: sql<string>`COALESCE(SUM(CASE WHEN ${leaveApplicationTable.leaveType} = ${LEAVE_TYPES.OFF_IN_LIEU} AND ${leaveApplicationTable.status} = ${LEAVE_APPLICATION_STATUS.PENDING} THEN CAST(${leaveApplicationTable.totalDays} AS DECIMAL) ELSE 0 END), 0)`,
        })
        .from(leaveApplicationTable)
        .where(
            and(
                inArray(leaveApplicationTable.userId, userIds),
                eq(leaveApplicationTable.year, year),
                inArray(leaveApplicationTable.status, [
                    LEAVE_APPLICATION_STATUS.APPROVED,
                    LEAVE_APPLICATION_STATUS.PENDING,
                ])
            )
        )
        .groupBy(leaveApplicationTable.userId);

    const statsMap = new Map(leaveStats.map((s) => [s.userId, s]));

    const usersData = balanceRows.map((row) => {
        const stats = statsMap.get(row.userId);
        const annualQuota = Number(row.annualQuota);
        const annualUsed = Number(stats?.annualUsed ?? 0);
        const annualPending = Number(stats?.annualPending ?? 0);
        const offInLieuQuotaDays = Number(row.offInLieuQuota ?? 0);
        const oilUsedDays = Number(stats?.oilDaysUsed ?? 0);
        const oilPendingDays = Number(stats?.oilDaysPending ?? 0);
        const offInLieuAvailableDays =
            offInLieuQuotaDays - oilUsedDays - oilPendingDays;
        const annualBalance =
            annualQuota +
            Math.max(0, offInLieuAvailableDays) -
            annualUsed -
            annualPending;

        return {
            userId: row.userId,
            userName: row.userName,
            annualBooked: (annualUsed + oilUsedDays).toFixed(2),
            annualBalance: annualBalance.toFixed(2),
            medicalUsed: Number(stats?.medicalUsed ?? 0).toFixed(2),
            othersUsed: Number(stats?.othersUsed ?? 0).toFixed(2),
            timeOffHoursUsed: Number(stats?.timeOffHoursUsed ?? 0).toFixed(2),
        };
    });

    return {
        users: usersData,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount: totalCount,
        }),
    };
}

export async function resetLeaveBalancesForNewYear(year: number) {
    const allUsers = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.isDeleted, false));

    if (allUsers.length === 0) {
        return { created: 0, skipped: 0, total: 0 };
    }

    const userIds = allUsers.map((u) => u.id);

    // Bulk fetch: users who already have a balance for the new year
    const existingBalances = await db
        .select({ userId: leaveBalanceTable.userId })
        .from(leaveBalanceTable)
        .where(
            and(
                inArray(leaveBalanceTable.userId, userIds),
                eq(leaveBalanceTable.year, year)
            )
        );
    const existingUserIds = new Set(existingBalances.map((b) => b.userId));

    // Bulk fetch: previous year's quotas for all users
    const prevBalances = await db
        .select({
            userId: leaveBalanceTable.userId,
            annualQuota: leaveBalanceTable.annualQuota,
            medicalQuota: leaveBalanceTable.medicalQuota,
            childcareQuota: leaveBalanceTable.childcareQuota,
            compassionateQuota: leaveBalanceTable.compassionateQuota,
        })
        .from(leaveBalanceTable)
        .where(
            and(
                inArray(leaveBalanceTable.userId, userIds),
                eq(leaveBalanceTable.year, year - 1)
            )
        );
    const prevBalanceMap = new Map(prevBalances.map((b) => [b.userId, b]));

    const usersToCreate = allUsers.filter((u) => !existingUserIds.has(u.id));

    if (usersToCreate.length === 0) {
        return { created: 0, skipped: allUsers.length, total: allUsers.length };
    }

    const valuesToInsert: NewLeaveBalance[] = usersToCreate.map((user) => {
        const prev = prevBalanceMap.get(user.id);
        return {
            userId: user.id,
            year,
            annualQuota: prev?.annualQuota ?? "14.00",
            medicalQuota: prev?.medicalQuota ?? "14.00",
            childcareQuota: prev?.childcareQuota ?? "6.00",
            compassionateQuota: prev?.compassionateQuota ?? "3.00",
            offInLieuQuota: "0.00",
        };
    });

    await db
        .insert(leaveBalanceTable)
        .values(valuesToInsert)
        .onConflictDoNothing();

    const created = usersToCreate.length;
    const skipped = allUsers.length - created;

    return { created, skipped, total: allUsers.length };
}
