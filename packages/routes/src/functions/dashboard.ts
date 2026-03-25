import type {
    AdminDashboardSummary,
    CapacityEntry,
    DashboardSummary,
    DepartmentCapacity,
    HoursBreakdown,
    TeamCapacityResponse,
} from "@gloo-work-portal/api-types";
import {
    LEAD_STATUS,
    LEAVE_APPLICATION_STATUS,
    POOF_PROFIT_TYPES,
    TASK_STATUS,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    campaignTable,
    clientTable,
    departmentTable,
    departmentUserTable,
    expenseTable,
    leadTable,
    leaveApplicationTable,
    projectAccessTable,
    projectTable,
    taskAssigneeTable,
    taskTable,
    timeEntryTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { formatToLocalDateString } from "@gloo-work-portal/utils/date";
import {
    addDays,
    differenceInDays,
    endOfMonth,
    endOfWeek,
    startOfMonth,
    startOfWeek,
    startOfYear,
} from "date-fns";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { getUnreadNotificationCount } from "./notification";

const DEFAULT_AVAILABLE_HOURS_PER_MONTH = 115;

async function getHoursForPeriod(
    userId: string,
    periodStart: Date,
    periodEnd: Date,
    expected: number
): Promise<HoursBreakdown> {
    const [result] = await db
        .select({
            totalHours: sql<number>`COALESCE(SUM(CAST(${timeEntryTable.durationInHours} AS numeric)), 0)`,
            billableHours: sql<number>`COALESCE(SUM(
                CASE
                    WHEN ${projectAccessTable.bHours} IS NOT NULL
                        AND (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric)) > 0
                    THEN CAST(${timeEntryTable.durationInHours} AS numeric)
                        * CAST(${projectAccessTable.bHours} AS numeric)
                        / (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric))
                    ELSE 0
                END
            ), 0)`,
            nonBillableHours: sql<number>`COALESCE(SUM(
                CASE
                    WHEN ${projectAccessTable.bHours} IS NOT NULL
                        AND (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric)) > 0
                    THEN CAST(${timeEntryTable.durationInHours} AS numeric)
                        * CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric)
                        / (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric))
                    ELSE CAST(${timeEntryTable.durationInHours} AS numeric)
                END
            ), 0)`,
        })
        .from(timeEntryTable)
        .leftJoin(
            projectAccessTable,
            and(
                eq(projectAccessTable.userId, timeEntryTable.userId),
                eq(projectAccessTable.projectId, timeEntryTable.projectId)
            )
        )
        .where(
            and(
                eq(timeEntryTable.userId, userId),
                gte(timeEntryTable.date, formatToLocalDateString(periodStart)),
                lte(timeEntryTable.date, formatToLocalDateString(periodEnd))
            )
        );

    return {
        logged: Number(result.totalHours),
        expected,
        billable: Number(result.billableHours),
        nonBillable: Number(result.nonBillableHours),
    };
}

async function getHoursSummary(userId: string) {
    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    const [userResult] = await db
        .select({
            availableHoursPerMonth: users.availableHoursPerMonth,
        })
        .from(users)
        .where(eq(users.id, userId));

    const monthlyHours =
        userResult?.availableHoursPerMonth ?? DEFAULT_AVAILABLE_HOURS_PER_MONTH;
    const weeklyHours = Math.round((monthlyHours * 7) / 30);

    const [weekly, monthly] = await Promise.all([
        getHoursForPeriod(userId, weekStart, weekEnd, weeklyHours),
        getHoursForPeriod(userId, monthStart, monthEnd, monthlyHours),
    ]);

    return { weekly, monthly };
}

async function getTaskCounts(userId: string) {
    const now = new Date();
    const weekEnd = addDays(now, 7);

    const tasks = await db
        .select({
            status: taskTable.status,
            dueDate: taskTable.dueDate,
        })
        .from(taskAssigneeTable)
        .innerJoin(taskTable, eq(taskAssigneeTable.taskId, taskTable.id))
        .where(
            and(
                eq(taskAssigneeTable.userId, userId),
                eq(taskTable.isDeleted, false),
                sql`${taskTable.status} != ${TASK_STATUS.CLOSED}`
            )
        );

    let newCount = 0;
    let inProgress = 0;
    let forReview = 0;
    let forRevision = 0;
    let onHold = 0;
    let delayed = 0;
    let dueThisWeek = 0;

    const todayStr = formatToLocalDateString(now);
    const weekEndStr = formatToLocalDateString(weekEnd);

    for (const task of tasks) {
        if (task.status === TASK_STATUS.NEW) newCount++;
        if (task.status === TASK_STATUS.IN_PROGRESS) inProgress++;
        if (task.status === TASK_STATUS.FOR_REVIEW) forReview++;
        if (task.status === TASK_STATUS.FOR_REVISION) forRevision++;
        if (task.status === TASK_STATUS.ON_HOLD) onHold++;
        if (task.status === TASK_STATUS.DELAYED) delayed++;
        if (
            task.dueDate &&
            task.dueDate >= todayStr &&
            task.dueDate <= weekEndStr
        )
            dueThisWeek++;
    }

    return {
        new: newCount,
        inProgress,
        forReview,
        forRevision,
        onHold,
        delayed,
        dueThisWeek,
    };
}

async function getExpenseSummary(userId: string) {
    const [result] = await db
        .select({
            unpaidCount: sql<number>`COUNT(*)`,
            unpaidAmount: sql<number>`COALESCE(SUM(${expenseTable.totalAmount}), 0)`,
        })
        .from(expenseTable)
        .where(
            and(
                eq(expenseTable.submittedBy, userId),
                eq(expenseTable.isDeleted, false),
                eq(expenseTable.isPaid, false)
            )
        );

    const count = Number(result.unpaidCount);
    const amount = Number(result.unpaidAmount);

    return {
        pendingCount: count,
        pendingAmount: amount,
        unpaidCount: count,
        unpaidAmount: amount,
    };
}

export async function getDashboardSummary(
    userId: string,
    isAdmin: boolean
): Promise<DashboardSummary> {
    const [
        hoursSummary,
        taskCounts,
        expenseSummary,
        notificationUnreadCount,
        teamAvailability,
    ] = await Promise.all([
        getHoursSummary(userId),
        getTaskCounts(userId),
        getExpenseSummary(userId),
        getUnreadNotificationCount(userId),
        isAdmin ? getTeamAvailability() : Promise.resolve(undefined),
    ]);

    return {
        weeklyHours: hoursSummary.weekly,
        monthlyHours: hoursSummary.monthly,
        taskCounts,
        expenseSummary,
        notificationUnreadCount,
        ...(teamAvailability ? { teamAvailability } : {}),
    };
}

function getRevenueForPeriod(startStr: string, endStr: string) {
    return db
        .select({
            total: sql<number>`COALESCE(SUM(CAST(${campaignTable.billedAmount} AS numeric)), 0)`,
        })
        .from(campaignTable)
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                eq(projectTable.isDeleted, false),
                eq(clientTable.isDeleted, false),
                sql`${campaignTable.startDate}::date <= ${endStr}::date`,
                sql`${campaignTable.endDate}::date >= ${startStr}::date`
            )
        );
}

function computeTrend(
    current: number,
    previous: number
): "up" | "down" | "neutral" {
    if (current > previous) return "up";
    if (current < previous) return "down";
    return "neutral";
}

async function getCashflowSummary() {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonthEnd = endOfMonth(now);
    const prevMonthStart = startOfMonth(
        new Date(now.getFullYear(), now.getMonth() - 1, 1)
    );
    const prevMonthEnd = endOfMonth(
        new Date(now.getFullYear(), now.getMonth() - 1, 1)
    );

    const currentMonthStartStr = formatToLocalDateString(currentMonthStart);
    const currentMonthEndStr = formatToLocalDateString(currentMonthEnd);
    const prevMonthStartStr = formatToLocalDateString(prevMonthStart);
    const prevMonthEndStr = formatToLocalDateString(prevMonthEnd);

    const expenseQuery = (startStr: string, endStr: string) =>
        db
            .select({
                total: sql<number>`COALESCE(SUM(${expenseTable.totalAmount}), 0)`,
            })
            .from(expenseTable)
            .where(
                and(
                    eq(expenseTable.isDeleted, false),
                    sql`${expenseTable.paymentDate} >= ${startStr}`,
                    sql`${expenseTable.paymentDate} <= ${endStr}`
                )
            );

    const [[currentRevenue], [currentExpenses], [prevRevenue], [prevExpenses]] =
        await Promise.all([
            getRevenueForPeriod(currentMonthStartStr, currentMonthEndStr),
            expenseQuery(currentMonthStartStr, currentMonthEndStr),
            getRevenueForPeriod(prevMonthStartStr, prevMonthEndStr),
            expenseQuery(prevMonthStartStr, prevMonthEndStr),
        ]);

    const currentNet =
        Number(currentRevenue.total) - Number(currentExpenses.total);
    const prevNet = Number(prevRevenue.total) - Number(prevExpenses.total);

    return {
        currentMonthNet: Number(currentNet.toFixed(2)),
        trend: computeTrend(currentNet, prevNet),
    };
}

async function getLeadPipelineSummary() {
    const activeStatuses: string[] = [
        LEAD_STATUS.NEW,
        LEAD_STATUS.QUALIFIED,
        LEAD_STATUS.IN_PROGRESS,
        LEAD_STATUS.WITH_CLIENT,
    ];

    const leads = await db
        .select({
            status: leadTable.status,
            estimatedValue: leadTable.estimatedValue,
            confidence: leadTable.confidence,
        })
        .from(leadTable)
        .where(eq(leadTable.isDeleted, false));

    let activeCount = 0;
    let totalValue = 0;
    let wonCount = 0;
    let closedCount = 0;

    for (const lead of leads) {
        if (activeStatuses.includes(lead.status)) {
            activeCount++;
            totalValue += Number(lead.estimatedValue ?? 0);
        }
        if (lead.status === LEAD_STATUS.WON) wonCount++;
        if (
            lead.status === LEAD_STATUS.WON ||
            lead.status === LEAD_STATUS.LOST ||
            lead.status === LEAD_STATUS.GHOSTED
        )
            closedCount++;
    }

    const avgCloseRate =
        closedCount > 0 ? Math.round((wonCount / closedCount) * 100) : 0;

    return {
        activeCount,
        totalValue: Number(totalValue.toFixed(2)),
        avgCloseRate,
    };
}

async function getTeamAvailability() {
    const now = new Date();
    const todayStr = formatToLocalDateString(now);
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const weekEndStr = formatToLocalDateString(weekEnd);

    const [[onLeaveToday], [onLeaveThisWeek], [teamSize]] = await Promise.all([
        db
            .select({
                count: sql<number>`COUNT(DISTINCT ${leaveApplicationTable.userId})`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.APPROVED
                    ),
                    lte(leaveApplicationTable.startDate, todayStr),
                    gte(leaveApplicationTable.endDate, todayStr)
                )
            ),
        db
            .select({
                count: sql<number>`COUNT(DISTINCT ${leaveApplicationTable.userId})`,
            })
            .from(leaveApplicationTable)
            .where(
                and(
                    eq(
                        leaveApplicationTable.status,
                        LEAVE_APPLICATION_STATUS.APPROVED
                    ),
                    lte(leaveApplicationTable.startDate, weekEndStr),
                    gte(leaveApplicationTable.endDate, todayStr)
                )
            ),
        db
            .select({ count: sql<number>`COUNT(*)` })
            .from(users)
            .where(eq(users.isDeleted, false)),
    ]);

    return {
        onLeaveToday: Number(onLeaveToday.count),
        onLeaveThisWeek: Number(onLeaveThisWeek.count),
        totalTeamSize: Number(teamSize.count),
    };
}

async function getCampaignSummary() {
    const now = new Date();
    const todayStr = formatToLocalDateString(now);

    const campaigns = await db
        .select({
            billedAmount: campaignTable.billedAmount,
            poofProfitAmount: campaignTable.poofProfitAmount,
            poofProfitType: campaignTable.poofProfitType,
        })
        .from(campaignTable)
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                eq(projectTable.isDeleted, false),
                eq(clientTable.isDeleted, false),
                sql`${campaignTable.startDate}::date <= ${todayStr}::date`,
                sql`${campaignTable.endDate}::date >= ${todayStr}::date`
            )
        );

    let totalPoofValue = 0;

    for (const campaign of campaigns) {
        const poofProfit =
            campaign.poofProfitType === POOF_PROFIT_TYPES.PERCENTAGE
                ? (Number(campaign.billedAmount) *
                      Number(campaign.poofProfitAmount)) /
                  100
                : Number(campaign.poofProfitAmount);
        totalPoofValue += poofProfit;
    }

    return {
        activeCount: campaigns.length,
        totalPoofValue: Number(totalPoofValue.toFixed(2)),
    };
}

async function getAnnualRevenue() {
    const now = new Date();
    const currentYearStart = formatToLocalDateString(startOfYear(now));
    const currentYearEnd = formatToLocalDateString(now);

    const prevYearStart = formatToLocalDateString(
        new Date(now.getFullYear() - 1, 0, 1)
    );
    const prevYearEnd = formatToLocalDateString(
        new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
    );

    const [[currentYear], [previousYear]] = await Promise.all([
        getRevenueForPeriod(currentYearStart, currentYearEnd),
        getRevenueForPeriod(prevYearStart, prevYearEnd),
    ]);

    const currentTotal = Number(currentYear.total);
    const prevTotal = Number(previousYear.total);

    return {
        currentYearTotal: Number(currentTotal.toFixed(2)),
        trend: computeTrend(currentTotal, prevTotal),
    };
}

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
    const [annualRevenue, cashflow, leadPipeline, teamAvailability, campaigns] =
        await Promise.all([
            getAnnualRevenue(),
            getCashflowSummary(),
            getLeadPipelineSummary(),
            getTeamAvailability(),
            getCampaignSummary(),
        ]);

    return {
        annualRevenue,
        cashflow,
        leadPipeline,
        teamAvailability,
        campaigns,
    };
}

export async function getTeamCapacity(
    startDate: string,
    endDate: string
): Promise<TeamCapacityResponse> {
    const [activeUsers, timeAggregations] = await Promise.all([
        db
            .select({
                userId: users.id,
                userName: users.name,
                availableHoursPerMonth: users.availableHoursPerMonth,
                departmentId: departmentTable.id,
                departmentName: departmentTable.name,
            })
            .from(users)
            .leftJoin(
                departmentUserTable,
                eq(departmentUserTable.userId, users.id)
            )
            .leftJoin(
                departmentTable,
                eq(departmentTable.id, departmentUserTable.departmentId)
            )
            .where(eq(users.isDeleted, false)),
        db
            .select({
                userId: timeEntryTable.userId,
                totalHours: sql<number>`COALESCE(SUM(CAST(${timeEntryTable.durationInHours} AS numeric)), 0)`,
                billableHours: sql<number>`COALESCE(SUM(
                    CASE
                        WHEN ${projectAccessTable.bHours} IS NOT NULL
                            AND (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric)) > 0
                        THEN CAST(${timeEntryTable.durationInHours} AS numeric)
                            * CAST(${projectAccessTable.bHours} AS numeric)
                            / (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric))
                        ELSE 0
                    END
                ), 0)`,
                nonBillableHours: sql<number>`COALESCE(SUM(
                    CASE
                        WHEN ${projectAccessTable.bHours} IS NOT NULL
                            AND (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric)) > 0
                        THEN CAST(${timeEntryTable.durationInHours} AS numeric)
                            * CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric)
                            / (CAST(${projectAccessTable.bHours} AS numeric) + CAST(COALESCE(${projectAccessTable.nbHours}, '0') AS numeric))
                        ELSE CAST(${timeEntryTable.durationInHours} AS numeric)
                    END
                ), 0)`,
            })
            .from(timeEntryTable)
            .leftJoin(
                projectAccessTable,
                and(
                    eq(projectAccessTable.userId, timeEntryTable.userId),
                    eq(projectAccessTable.projectId, timeEntryTable.projectId)
                )
            )
            .where(
                and(
                    gte(timeEntryTable.date, startDate),
                    lte(timeEntryTable.date, endDate)
                )
            )
            .groupBy(timeEntryTable.userId),
    ]);

    const timeMap = new Map(timeAggregations.map((t) => [t.userId, t]));

    const daysInRange =
        differenceInDays(new Date(endDate), new Date(startDate)) + 1;

    const entries: CapacityEntry[] = activeUsers.map((user) => {
        const time = timeMap.get(user.userId);
        const monthlyHours =
            user.availableHoursPerMonth ?? DEFAULT_AVAILABLE_HOURS_PER_MONTH;
        const availableHours = Number(
            ((monthlyHours * daysInRange) / 30).toFixed(1)
        );

        return {
            userId: user.userId,
            userName: user.userName,
            departmentId: user.departmentId,
            departmentName: user.departmentName,
            totalHours: Number(Number(time?.totalHours ?? 0).toFixed(1)),
            billableHours: Number(Number(time?.billableHours ?? 0).toFixed(1)),
            nonBillableHours: Number(
                Number(time?.nonBillableHours ?? 0).toFixed(1)
            ),
            availableHours,
        };
    });

    const departmentMap = new Map<string, DepartmentCapacity>();
    const unassigned: CapacityEntry[] = [];

    for (const entry of entries) {
        if (!entry.departmentId || !entry.departmentName) {
            unassigned.push(entry);
            continue;
        }

        const existing = departmentMap.get(entry.departmentId);
        if (existing) {
            existing.totalHours += entry.totalHours;
            existing.billableHours += entry.billableHours;
            existing.nonBillableHours += entry.nonBillableHours;
            existing.availableHours += entry.availableHours;
            existing.members.push(entry);
        } else {
            departmentMap.set(entry.departmentId, {
                departmentId: entry.departmentId,
                departmentName: entry.departmentName,
                totalHours: entry.totalHours,
                billableHours: entry.billableHours,
                nonBillableHours: entry.nonBillableHours,
                availableHours: entry.availableHours,
                members: [entry],
            });
        }
    }

    const departments = [...departmentMap.values()].map((dept) => ({
        ...dept,
        totalHours: Number(dept.totalHours.toFixed(1)),
        billableHours: Number(dept.billableHours.toFixed(1)),
        nonBillableHours: Number(dept.nonBillableHours.toFixed(1)),
        availableHours: Number(dept.availableHours.toFixed(1)),
    }));

    return { departments, unassigned };
}
