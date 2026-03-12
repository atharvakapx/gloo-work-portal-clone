import type {
    AdminDashboardSummary,
    DashboardSummary,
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
    expenseTable,
    leadTable,
    leaveApplicationTable,
    projectTable,
    taskAssigneeTable,
    taskTable,
    timeEntryTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { formatToLocalDateString } from "@gloo-work-portal/utils/date";
import {
    addDays,
    endOfMonth,
    endOfWeek,
    startOfMonth,
    startOfWeek,
} from "date-fns";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { getUnreadNotificationCount } from "./notification";

function toDateStr(date: Date): string {
    return formatToLocalDateString(date);
}

async function getWeeklyHours(userId: string) {
    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

    const [result] = await db
        .select({
            totalHours: sql<number>`COALESCE(SUM(CAST(${timeEntryTable.durationInHours} AS numeric)), 0)`,
        })
        .from(timeEntryTable)
        .where(
            and(
                eq(timeEntryTable.userId, userId),
                gte(timeEntryTable.date, toDateStr(weekStart)),
                lte(timeEntryTable.date, toDateStr(weekEnd))
            )
        );

    return { logged: Number(result.totalHours), expected: 40 };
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
                eq(taskTable.isDeleted, false)
            )
        );

    let inProgress = 0;
    let forReview = 0;
    let blocked = 0;
    let dueThisWeek = 0;

    const todayStr = toDateStr(now);
    const weekEndStr = toDateStr(weekEnd);

    for (const task of tasks) {
        if (task.status === TASK_STATUS.IN_PROGRESS) inProgress++;
        if (task.status === TASK_STATUS.FOR_REVIEW) forReview++;
        if (
            task.status === TASK_STATUS.ON_HOLD ||
            task.status === TASK_STATUS.DELAYED
        )
            blocked++;
        if (
            task.dueDate &&
            task.dueDate >= todayStr &&
            task.dueDate <= weekEndStr &&
            task.status !== TASK_STATUS.CLOSED
        )
            dueThisWeek++;
    }

    return { inProgress, forReview, blocked, dueThisWeek };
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
    userId: string
): Promise<DashboardSummary> {
    const [weeklyHours, taskCounts, expenseSummary, notificationUnreadCount] =
        await Promise.all([
            getWeeklyHours(userId),
            getTaskCounts(userId),
            getExpenseSummary(userId),
            getUnreadNotificationCount(userId),
        ]);

    return {
        weeklyHours,
        taskCounts,
        expenseSummary,
        notificationUnreadCount,
    };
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

    const currentMonthStartStr = toDateStr(currentMonthStart);
    const currentMonthEndStr = toDateStr(currentMonthEnd);
    const prevMonthStartStr = toDateStr(prevMonthStart);
    const prevMonthEndStr = toDateStr(prevMonthEnd);

    const revenueQuery = (startStr: string, endStr: string) =>
        db
            .select({
                total: sql<number>`COALESCE(SUM(CAST(${campaignTable.billedAmount} AS numeric)), 0)`,
            })
            .from(campaignTable)
            .innerJoin(
                projectTable,
                eq(campaignTable.projectId, projectTable.id)
            )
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
            revenueQuery(currentMonthStartStr, currentMonthEndStr),
            expenseQuery(currentMonthStartStr, currentMonthEndStr),
            revenueQuery(prevMonthStartStr, prevMonthEndStr),
            expenseQuery(prevMonthStartStr, prevMonthEndStr),
        ]);

    const currentNet =
        Number(currentRevenue.total) - Number(currentExpenses.total);
    const prevNet = Number(prevRevenue.total) - Number(prevExpenses.total);

    let trend: "up" | "down" | "neutral" = "neutral";
    if (currentNet > prevNet) trend = "up";
    else if (currentNet < prevNet) trend = "down";

    return { currentMonthNet: Number(currentNet.toFixed(2)), trend };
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
    const todayStr = toDateStr(now);
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const weekEndStr = toDateStr(weekEnd);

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
    const todayStr = toDateStr(now);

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

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
    const [cashflow, leadPipeline, teamAvailability, campaigns] =
        await Promise.all([
            getCashflowSummary(),
            getLeadPipelineSummary(),
            getTeamAvailability(),
            getCampaignSummary(),
        ]);

    return { cashflow, leadPipeline, teamAvailability, campaigns };
}
