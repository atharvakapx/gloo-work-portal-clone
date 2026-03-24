import type {
    CashflowCurrentMonthDetails,
    CashflowInvoice,
    CashflowMonth,
    CashflowPeriodSummary,
} from "@gloo-work-portal/api-types";
import { buildSortQuery } from "@gloo-work-portal/api-utils/db";
import {
    COST_TYPES,
    EXCLUDED_COST_DEPARTMENTS,
    POOF_PROFIT_TYPES,
    PROJECT_TYPE,
    RENEWAL_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    campaignTable,
    clientTable,
    costTable,
    departmentTable,
    departmentUserTable,
    expenseTable,
    projectInvoiceTable,
    projectTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { InvoiceStatusValue } from "@gloo-work-portal/types/db";
import {
    formatToLocalDateString,
    getInclusiveMonthCount,
} from "@gloo-work-portal/utils/date";
import { storage } from "@gloo-work-portal/services/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import {
    addMonths,
    endOfMonth,
    formatDate,
    parse,
    startOfMonth,
} from "date-fns";
import { and, between, eq, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

/**
 * Format a Date to a YYYY-MM-DD string using local timezone.
 * Avoids toISOString() which converts to UTC and can shift dates by ±1 day.
 */
function toDateStr(date: Date): string {
    return formatToLocalDateString(date);
}

/**
 * Get the count of internal (non-deleted) users, excluding users
 * in the "External Vendor" department.
 * Used for dynamically calculating per-user subscription costs.
 */
async function getInternalUserCount(): Promise<number> {
    const [{ usersCount }] = await db
        .select({
            usersCount: sql<number>`COUNT(DISTINCT ${users.id}) FILTER (WHERE NOT EXISTS (
                    SELECT 1 FROM ${departmentUserTable}
                    INNER JOIN ${departmentTable} ON ${departmentTable.id} = ${departmentUserTable.departmentId}
                    WHERE ${departmentUserTable.userId} = ${users.id}
                    AND ${departmentTable.name} = ${EXCLUDED_COST_DEPARTMENTS.EXTERNAL_VENDOR}
                ))`,
        })
        .from(users)
        .where(eq(users.isDeleted, false));

    return Number(usersCount);
}

/**
 * Compute the effective total cost for a cost entry.
 * If isTotal is true, use the stored totalCost. Otherwise, multiply per-user cost by current user count.
 */
function computeEffectiveTotalCost(
    cost: { isTotal: boolean; cost: string; totalCost: string },
    internalUserCount: number
): number {
    if (cost.isTotal) {
        return Number(cost.totalCost);
    }
    return Number(cost.cost) * internalUserCount;
}

/**
 * Get campaign revenue for a specific month.
 * Campaign billedAmount is divided EQUALLY across months from startDate to endDate.
 */
async function getCampaignRevenueForMonth(
    monthStart: Date,
    monthEnd: Date
): Promise<number> {
    // Get all campaigns that span this month
    const campaigns = await db
        .select({
            billedAmount: campaignTable.billedAmount,
            startDate: campaignTable.startDate,
            endDate: campaignTable.endDate,
        })
        .from(campaignTable)
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                eq(projectTable.isDeleted, false),
                eq(clientTable.isDeleted, false),
                // Campaign must overlap with this month
                sql`${campaignTable.startDate}::date <= ${toDateStr(monthEnd)}::date`,
                sql`${campaignTable.endDate}::date >= ${toDateStr(monthStart)}::date`
            )
        );

    let totalRevenue = 0;

    for (const campaign of campaigns) {
        const monthCount = getInclusiveMonthCount(
            campaign.startDate,
            campaign.endDate
        );
        const monthlyAmount = Number(campaign.billedAmount) / monthCount;
        totalRevenue += monthlyAmount;
    }

    return totalRevenue;
}

/**
 * Get campaign costs (proof tracker costs) for a specific month.
 * Cost = (billedAmount - poofProfitAmount) divided equally across months.
 */
async function getCampaignCostsForMonth(
    monthStart: Date,
    monthEnd: Date
): Promise<number> {
    const campaigns = await db
        .select({
            billedAmount: campaignTable.billedAmount,
            poofProfitAmount: campaignTable.poofProfitAmount,
            poofProfitType: campaignTable.poofProfitType,
            startDate: campaignTable.startDate,
            endDate: campaignTable.endDate,
        })
        .from(campaignTable)
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                eq(projectTable.isDeleted, false),
                eq(clientTable.isDeleted, false),
                sql`${campaignTable.startDate}::date <= ${toDateStr(monthEnd)}::date`,
                sql`${campaignTable.endDate}::date >= ${toDateStr(monthStart)}::date`
            )
        );

    let totalCost = 0;

    for (const campaign of campaigns) {
        const monthCount = getInclusiveMonthCount(
            campaign.startDate,
            campaign.endDate
        );

        // Calculate actual poof profit amount
        let poofProfit = Number(campaign.poofProfitAmount);
        if (campaign.poofProfitType === POOF_PROFIT_TYPES.PERCENTAGE) {
            poofProfit =
                (Number(campaign.billedAmount) *
                    Number(campaign.poofProfitAmount)) /
                100;
        }

        const campaignCost = Number(campaign.billedAmount) - poofProfit;
        const monthlyCost = campaignCost / monthCount;
        totalCost += monthlyCost;
    }

    return totalCost;
}

/**
 * Get project revenue from ALL invoices by invoiceDate month.
 */
async function getProjectRevenueForMonth(
    monthStart: Date,
    monthEnd: Date
): Promise<number> {
    const [result] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${projectInvoiceTable.amount}), 0)`,
        })
        .from(projectInvoiceTable)
        .innerJoin(
            projectTable,
            eq(projectInvoiceTable.projectId, projectTable.id)
        )
        .where(
            and(
                eq(projectTable.isDeleted, false),
                between(
                    projectInvoiceTable.invoiceDate,
                    toDateStr(monthStart),
                    toDateStr(monthEnd)
                )
            )
        );

    return Number(result.total);
}

/**
 * Get paid and unpaid invoice totals for a month.
 */
async function getInvoiceTotalsForMonth(
    monthStart: Date,
    monthEnd: Date
): Promise<{ paidInvoices: number; unpaidInvoices: number }> {
    const invoices = await db
        .select({
            amount: projectInvoiceTable.amount,
            status: projectInvoiceTable.status,
        })
        .from(projectInvoiceTable)
        .innerJoin(
            projectTable,
            eq(projectInvoiceTable.projectId, projectTable.id)
        )
        .where(
            and(
                eq(projectTable.isDeleted, false),
                between(
                    projectInvoiceTable.invoiceDate,
                    toDateStr(monthStart),
                    toDateStr(monthEnd)
                )
            )
        );

    let paidInvoices = 0;
    let unpaidInvoices = 0;

    for (const inv of invoices) {
        if (inv.status === "paid") {
            paidInvoices += Number(inv.amount);
        } else {
            unpaidInvoices += Number(inv.amount);
        }
    }

    return { paidInvoices, unpaidInvoices };
}

/**
 * Get ALL expenses for a month by paymentDate (regardless of isPaid status).
 */
async function getExpensesForMonth(
    monthStart: Date,
    monthEnd: Date
): Promise<number> {
    const [result] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${expenseTable.totalAmount}), 0)`,
        })
        .from(expenseTable)
        .where(
            and(
                eq(expenseTable.isDeleted, false),
                between(
                    expenseTable.paymentDate,
                    toDateStr(monthStart),
                    toDateStr(monthEnd)
                )
            )
        );

    return Number(result.total);
}

/**
 * Get costs for a month:
 * - Monthly renewal: Cost appears every month where renewalDate <= monthEnd AND (isOngoing OR endDate >= monthStart)
 * - Annual renewal: Cost appears ONLY in renewal month AND (isOngoing OR endDate >= monthStart)
 * - Fixed/one-time: Cost appears only in the month of the renewalDate (payment date)
 */
async function getCostsForMonth(
    monthStart: Date,
    monthEnd: Date,
    internalUserCount: number
): Promise<number> {
    const monthStartStr = toDateStr(monthStart);
    const monthEndStr = toDateStr(monthEnd);

    const costFields = {
        isTotal: costTable.isTotal,
        cost: costTable.cost,
        totalCost: costTable.totalCost,
    };

    // Monthly costs - only where renewalDate <= monthEnd (cost has started)
    // and either ongoing or endDate >= monthStart (cost hasn't ended)
    const monthlyCosts = await db
        .select(costFields)
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.type, COST_TYPES.SUBSCRIPTION),
                eq(costTable.renewalType, RENEWAL_TYPES.MONTHLY),
                sql`${costTable.renewalDate} <= ${monthEndStr}::date`,
                sql`(${costTable.isOngoing} = true OR ${costTable.endDate} >= ${monthStartStr}::date)`
            )
        );

    let monthlyTotal = 0;
    for (const cost of monthlyCosts) {
        monthlyTotal += computeEffectiveTotalCost(cost, internalUserCount);
    }

    // Annual costs - match by anniversary month, not exact date
    const annualCosts = await db
        .select(costFields)
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.type, COST_TYPES.SUBSCRIPTION),
                eq(costTable.renewalType, RENEWAL_TYPES.ANNUAL),
                sql`EXTRACT(MONTH FROM ${costTable.renewalDate}::date) = EXTRACT(MONTH FROM ${monthStartStr}::date)`,
                sql`${costTable.renewalDate} <= ${monthEndStr}::date`,
                sql`(${costTable.isOngoing} = true OR ${costTable.endDate} >= ${monthStartStr}::date)`
            )
        );

    let annualTotal = 0;
    for (const cost of annualCosts) {
        annualTotal += computeEffectiveTotalCost(cost, internalUserCount);
    }

    // Fixed/one-time costs - renewalType IS NULL, type is fixed, renewalDate falls in this month
    const fixedCosts = await db
        .select(costFields)
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.type, COST_TYPES.FIXED),
                sql`${costTable.renewalType} IS NULL`,
                between(costTable.renewalDate, monthStartStr, monthEndStr)
            )
        );

    let fixedTotal = 0;
    for (const cost of fixedCosts) {
        fixedTotal += computeEffectiveTotalCost(cost, internalUserCount);
    }

    return Number((monthlyTotal + annualTotal + fixedTotal).toFixed(2));
}

/**
 * Get cashflow details for a specific month.
 */
async function getMonthDetails(
    start: Date,
    end: Date,
    label: string
): Promise<CashflowCurrentMonthDetails> {
    const internalUserCount = await getInternalUserCount();

    // Get all data in parallel for efficiency
    const [
        campaignRevenue,
        projectRevenue,
        projectRevenueByType,
        expenses,
        costs,
        proofTrackerCosts,
        invoiceTotals,
    ] = await Promise.all([
        getCampaignRevenueForMonth(start, end),
        getProjectRevenueForMonth(start, end),
        getProjectRevenueByTypeForDateRange(start, end),
        getExpensesForMonth(start, end),
        getCostsForMonth(start, end, internalUserCount),
        getCampaignCostsForMonth(start, end),
        getInvoiceTotalsForMonth(start, end),
    ]);

    const revenue = Number((campaignRevenue + projectRevenue).toFixed(2));
    const totalCosts = Number(
        (expenses + costs + proofTrackerCosts).toFixed(2)
    );
    const netCashflow = Number((revenue - totalCosts).toFixed(2));

    return {
        month: label,
        revenue,
        campaignRevenue,
        projectRevenue,
        projectTypeRevenue: projectRevenueByType.projectTypeRevenue,
        retainerRevenue: projectRevenueByType.retainerRevenue,
        expenses,
        costs,
        proofTrackerCosts,
        totalCosts,
        netCashflow,
        paidInvoices: invoiceTotals.paidInvoices,
        unpaidInvoices: invoiceTotals.unpaidInvoices,
    };
}

export async function getCashflowStats(year?: number) {
    const months: { start: Date; end: Date; label: string }[] = [];

    if (year) {
        // Generate Jan-Dec of the specified year
        for (let i = 0; i < 12; i++) {
            const date = new Date(year, i, 1);
            months.push({
                start: startOfMonth(date),
                end: endOfMonth(date),
                label: formatDate(date, "MMM-yyyy"),
            });
        }
    } else {
        // Default: next 12 months (including current)
        const now = new Date();
        for (let i = 0; i < 12; i++) {
            const date = addMonths(now, i);
            months.push({
                start: startOfMonth(date),
                end: endOfMonth(date),
                label: formatDate(date, "MMM-yyyy"),
            });
        }
    }

    // Get full month details for all months (reuse first element as currentMonth)
    const monthDetailsPromises = months.map(({ start, end, label }) =>
        getMonthDetails(start, end, label)
    );

    const allMonthDetails = await Promise.all(monthDetailsPromises);

    // Extract current month from the first element (avoids duplicate fetch)
    const currentMonth = allMonthDetails[0];

    const monthlyTrend: CashflowMonth[] = allMonthDetails.map((details) => ({
        month: details.month,
        revenue: details.revenue,
        totalCosts: details.totalCosts,
        netCashflow: details.netCashflow,
        paidInvoices: details.paidInvoices,
        unpaidInvoices: details.unpaidInvoices,
    }));

    // ---------- SUMMARIES (next N months) ----------
    const sumNet = (n: number) =>
        monthlyTrend.slice(0, n).reduce((sum, m) => sum + m.netCashflow, 0);

    const summary: CashflowPeriodSummary = {
        next1Month: sumNet(1),
        next3Months: sumNet(3),
        next6Months: sumNet(6),
        next12Months: sumNet(12),
    };

    return {
        currentMonth,
        monthlyTrend,
        summary,
    };
}

export async function getCashflowMonthDetails(
    month: string
): Promise<CashflowCurrentMonthDetails> {
    // Parse month string from "MMM-yyyy" format (e.g., "Jan-2024")
    const date = parse(month, "MMM-yyyy", new Date());
    const start = startOfMonth(date);
    const end = endOfMonth(date);

    return getMonthDetails(start, end, month);
}

// ========== DATE RANGE FUNCTIONS ==========

/**
 * Get campaign revenue for a specific date range.
 * Campaign billedAmount is divided EQUALLY across months from startDate to endDate.
 */
async function getCampaignRevenueForDateRange(
    startDate: Date,
    endDate: Date
): Promise<number> {
    // Get all campaigns that overlap with the date range
    const campaigns = await db
        .select({
            billedAmount: campaignTable.billedAmount,
            startDate: campaignTable.startDate,
            endDate: campaignTable.endDate,
        })
        .from(campaignTable)
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                eq(projectTable.isDeleted, false),
                eq(clientTable.isDeleted, false),
                sql`${campaignTable.startDate}::date <= ${toDateStr(endDate)}::date`,
                sql`${campaignTable.endDate}::date >= ${toDateStr(startDate)}::date`
            )
        );

    let totalRevenue = 0;

    for (const campaign of campaigns) {
        const monthCount = getInclusiveMonthCount(
            campaign.startDate,
            campaign.endDate
        );
        const monthlyAmount = Number(campaign.billedAmount) / monthCount;

        // Calculate how many months of this campaign fall within the date range
        const campaignStart = new Date(campaign.startDate);
        const campaignEnd = new Date(campaign.endDate);
        const rangeStart =
            startDate > campaignStart ? startDate : campaignStart;
        const rangeEnd = endDate < campaignEnd ? endDate : campaignEnd;

        const monthsInRange = getInclusiveMonthCount(
            toDateStr(rangeStart),
            toDateStr(rangeEnd)
        );

        totalRevenue += monthlyAmount * monthsInRange;
    }

    return totalRevenue;
}

/**
 * Get campaign costs (proof tracker costs) for a specific date range.
 * Cost = (billedAmount - poofProfitAmount) divided equally across months.
 */
async function getCampaignCostsForDateRange(
    startDate: Date,
    endDate: Date
): Promise<number> {
    const campaigns = await db
        .select({
            billedAmount: campaignTable.billedAmount,
            poofProfitAmount: campaignTable.poofProfitAmount,
            poofProfitType: campaignTable.poofProfitType,
            startDate: campaignTable.startDate,
            endDate: campaignTable.endDate,
        })
        .from(campaignTable)
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                eq(projectTable.isDeleted, false),
                eq(clientTable.isDeleted, false),
                sql`${campaignTable.startDate}::date <= ${toDateStr(endDate)}::date`,
                sql`${campaignTable.endDate}::date >= ${toDateStr(startDate)}::date`
            )
        );

    let totalCost = 0;

    for (const campaign of campaigns) {
        const monthCount = getInclusiveMonthCount(
            campaign.startDate,
            campaign.endDate
        );

        // Calculate actual poof profit amount
        let poofProfit = Number(campaign.poofProfitAmount);
        if (campaign.poofProfitType === POOF_PROFIT_TYPES.PERCENTAGE) {
            poofProfit =
                (Number(campaign.billedAmount) *
                    Number(campaign.poofProfitAmount)) /
                100;
        }

        const campaignCost = Number(campaign.billedAmount) - poofProfit;
        const monthlyCost = campaignCost / monthCount;

        // Calculate how many months of this campaign fall within the date range
        const campaignStart = new Date(campaign.startDate);
        const campaignEnd = new Date(campaign.endDate);
        const rangeStart =
            startDate > campaignStart ? startDate : campaignStart;
        const rangeEnd = endDate < campaignEnd ? endDate : campaignEnd;

        const monthsInRange = getInclusiveMonthCount(
            toDateStr(rangeStart),
            toDateStr(rangeEnd)
        );

        totalCost += monthlyCost * monthsInRange;
    }

    return totalCost;
}

/**
 * Get project revenue from ALL invoices by invoiceDate within date range.
 */
async function getProjectRevenueForDateRange(
    startDate: Date,
    endDate: Date
): Promise<number> {
    const [result] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${projectInvoiceTable.amount}), 0)`,
        })
        .from(projectInvoiceTable)
        .innerJoin(
            projectTable,
            eq(projectInvoiceTable.projectId, projectTable.id)
        )
        .where(
            and(
                eq(projectTable.isDeleted, false),
                between(
                    projectInvoiceTable.invoiceDate,
                    toDateStr(startDate),
                    toDateStr(endDate)
                )
            )
        );

    return Number(result.total);
}

/**
 * Get project revenue by type (project vs retainer) for a date range.
 * Returns separate totals for "project" and "retainer" types.
 * Includes ALL invoices (both paid and unpaid).
 */
async function getProjectRevenueByTypeForDateRange(
    startDate: Date,
    endDate: Date
): Promise<{ projectTypeRevenue: number; retainerRevenue: number }> {
    const invoices = await db
        .select({
            amount: projectInvoiceTable.amount,
            projectType: projectTable.type,
        })
        .from(projectInvoiceTable)
        .innerJoin(
            projectTable,
            eq(projectInvoiceTable.projectId, projectTable.id)
        )
        .where(
            and(
                eq(projectTable.isDeleted, false),
                between(
                    projectInvoiceTable.invoiceDate,
                    toDateStr(startDate),
                    toDateStr(endDate)
                )
            )
        );

    let projectTypeRevenue = 0;
    let retainerRevenue = 0;

    for (const inv of invoices) {
        const amount = Number(inv.amount);
        if (inv.projectType === PROJECT_TYPE.PROJECT) {
            projectTypeRevenue += amount;
        } else if (inv.projectType === PROJECT_TYPE.RETAINER) {
            retainerRevenue += amount;
        }
    }

    return { projectTypeRevenue, retainerRevenue };
}

/**
 * Get paid and unpaid invoice totals for a date range.
 */
async function getInvoiceTotalsForDateRange(
    startDate: Date,
    endDate: Date
): Promise<{ paidInvoices: number; unpaidInvoices: number }> {
    const invoices = await db
        .select({
            amount: projectInvoiceTable.amount,
            status: projectInvoiceTable.status,
        })
        .from(projectInvoiceTable)
        .innerJoin(
            projectTable,
            eq(projectInvoiceTable.projectId, projectTable.id)
        )
        .where(
            and(
                eq(projectTable.isDeleted, false),
                between(
                    projectInvoiceTable.invoiceDate,
                    toDateStr(startDate),
                    toDateStr(endDate)
                )
            )
        );

    let paidInvoices = 0;
    let unpaidInvoices = 0;

    for (const inv of invoices) {
        if (inv.status === "paid") {
            paidInvoices += Number(inv.amount);
        } else {
            unpaidInvoices += Number(inv.amount);
        }
    }

    return { paidInvoices, unpaidInvoices };
}

/**
 * Get ALL expenses for a date range by paymentDate (regardless of isPaid status).
 */
async function getExpensesForDateRange(
    startDate: Date,
    endDate: Date
): Promise<number> {
    const [result] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${expenseTable.totalAmount}), 0)`.as(
                "total"
            ),
        })
        .from(expenseTable)
        .where(
            and(
                eq(expenseTable.isDeleted, false),
                between(
                    expenseTable.paymentDate,
                    toDateStr(startDate),
                    toDateStr(endDate)
                )
            )
        );

    return Number(result.total);
}

/**
 * Get costs for a date range:
 * - Monthly renewal: Calculate overlapping months between [max(rangeStart, renewalDate), min(rangeEnd, endDate or rangeEnd)]
 * - Annual renewal: Check if renewal date falls within range AND (isOngoing OR endDate >= rangeStart)
 * - Fixed/one-time: Check if renewalDate (payment date) falls within range
 */
async function getCostsForDateRange(
    rangeStart: Date,
    rangeEnd: Date
): Promise<number> {
    const rangeStartStr = toDateStr(rangeStart);
    const rangeEndStr = toDateStr(rangeEnd);
    const internalUserCount = await getInternalUserCount();

    const costFields = {
        isTotal: costTable.isTotal,
        cost: costTable.cost,
        totalCost: costTable.totalCost,
        renewalDate: costTable.renewalDate,
        isOngoing: costTable.isOngoing,
        costEndDate: costTable.endDate,
    };

    // Monthly costs - fetch individually to calculate overlapping months per cost
    const monthlyCosts = await db
        .select(costFields)
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.type, COST_TYPES.SUBSCRIPTION),
                eq(costTable.renewalType, RENEWAL_TYPES.MONTHLY),
                sql`${costTable.renewalDate} <= ${rangeEndStr}::date`,
                sql`(${costTable.isOngoing} = true OR ${costTable.endDate} >= ${rangeStartStr}::date)`
            )
        );

    let monthlyTotal = 0;
    for (const cost of monthlyCosts) {
        const effectiveCost = computeEffectiveTotalCost(
            cost,
            internalUserCount
        );
        const costStart = new Date(cost.renewalDate!);
        const costEnd =
            !cost.isOngoing && cost.costEndDate
                ? new Date(cost.costEndDate)
                : rangeEnd;
        const effectiveStart = rangeStart > costStart ? rangeStart : costStart;
        const effectiveEnd = rangeEnd < costEnd ? rangeEnd : costEnd;

        const months = getInclusiveMonthCount(
            toDateStr(effectiveStart),
            toDateStr(effectiveEnd)
        );
        monthlyTotal += effectiveCost * months;
    }

    // Annual costs - fetch individually and count anniversaries within range
    const annualCosts = await db
        .select(costFields)
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.type, COST_TYPES.SUBSCRIPTION),
                eq(costTable.renewalType, RENEWAL_TYPES.ANNUAL),
                sql`${costTable.renewalDate} <= ${rangeEndStr}::date`,
                sql`(${costTable.isOngoing} = true OR ${costTable.endDate} >= ${rangeStartStr}::date)`
            )
        );

    let annualTotal = 0;
    for (const cost of annualCosts) {
        const effectiveCost = computeEffectiveTotalCost(
            cost,
            internalUserCount
        );
        const renewalDate = new Date(cost.renewalDate!);
        const costEnd =
            !cost.isOngoing && cost.costEndDate
                ? new Date(cost.costEndDate)
                : rangeEnd;
        const effectiveEnd = rangeEnd < costEnd ? rangeEnd : costEnd;

        // Count how many anniversary months fall within the range
        let count = 0;
        const startYear = Math.max(
            rangeStart.getFullYear(),
            renewalDate.getFullYear()
        );
        const endYear = effectiveEnd.getFullYear();

        for (let year = startYear; year <= endYear; year++) {
            const anniversary = new Date(
                year,
                renewalDate.getMonth(),
                renewalDate.getDate()
            );
            if (
                anniversary >= rangeStart &&
                anniversary <= effectiveEnd &&
                anniversary >= renewalDate
            ) {
                count++;
            }
        }

        annualTotal += effectiveCost * count;
    }

    // Fixed/one-time costs - renewalType IS NULL, type is fixed, renewalDate within range
    const fixedCosts = await db
        .select({
            isTotal: costTable.isTotal,
            cost: costTable.cost,
            totalCost: costTable.totalCost,
        })
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.type, COST_TYPES.FIXED),
                sql`${costTable.renewalType} IS NULL`,
                between(costTable.renewalDate, rangeStartStr, rangeEndStr)
            )
        );

    let fixedTotal = 0;
    for (const cost of fixedCosts) {
        fixedTotal += computeEffectiveTotalCost(cost, internalUserCount);
    }

    return Number((monthlyTotal + annualTotal + fixedTotal).toFixed(2));
}

/**
 * Get cashflow details for a specific date range.
 */
export async function getCashflowStatsForDateRange(
    startDate: Date,
    endDate: Date
): Promise<CashflowCurrentMonthDetails> {
    // Get all data in parallel for efficiency
    const [
        campaignRevenue,
        projectRevenue,
        projectRevenueByType,
        expenses,
        costs,
        proofTrackerCosts,
        invoiceTotals,
    ] = await Promise.all([
        getCampaignRevenueForDateRange(startDate, endDate),
        getProjectRevenueForDateRange(startDate, endDate),
        getProjectRevenueByTypeForDateRange(startDate, endDate),
        getExpensesForDateRange(startDate, endDate),
        getCostsForDateRange(startDate, endDate),
        getCampaignCostsForDateRange(startDate, endDate),
        getInvoiceTotalsForDateRange(startDate, endDate),
    ]);

    const revenue = Number((campaignRevenue + projectRevenue).toFixed(2));
    const totalCosts = Number(
        (expenses + costs + proofTrackerCosts).toFixed(2)
    );
    const netCashflow = Number((revenue - totalCosts).toFixed(2));

    // Format date range for label
    const label = `${formatDate(startDate, "MMM dd, yyyy")} - ${formatDate(endDate, "MMM dd, yyyy")}`;

    return {
        month: label,
        revenue,
        campaignRevenue,
        projectRevenue,
        projectTypeRevenue: projectRevenueByType.projectTypeRevenue,
        retainerRevenue: projectRevenueByType.retainerRevenue,
        expenses,
        costs,
        proofTrackerCosts,
        totalCosts,
        netCashflow,
        paidInvoices: invoiceTotals.paidInvoices,
        unpaidInvoices: invoiceTotals.unpaidInvoices,
    };
}

const INVOICE_ALLOWED_SORT_COLUMNS = [
    "invoiceDate",
    "amount",
    "createdAt",
    "updatedAt",
];

export async function getAllInvoices(params: ApiParams, status?: string) {
    const conditions = [eq(projectTable.isDeleted, false)];

    if (status) {
        conditions.push(
            eq(projectInvoiceTable.status, status as InvoiceStatusValue)
        );
    }

    const where = and(...conditions);

    const sortingQuery = buildSortQuery({
        table: projectInvoiceTable,
        sort: params.sort,
        sortColumns: INVOICE_ALLOWED_SORT_COLUMNS,
    });

    const query = db
        .select({
            id: projectInvoiceTable.id,
            projectId: projectInvoiceTable.projectId,
            invoiceDate: projectInvoiceTable.invoiceDate,
            amount: projectInvoiceTable.amount,
            status: projectInvoiceTable.status,
            fileId: projectInvoiceTable.fileId,
            fileKey: uploadTable.key,
            projectName: projectTable.title,
            clientId: clientTable.id,
            clientName: clientTable.organizationName,
            updatedAt: projectInvoiceTable.updatedAt,
        })
        .from(projectInvoiceTable)
        .innerJoin(
            projectTable,
            eq(projectInvoiceTable.projectId, projectTable.id)
        )
        .innerJoin(clientTable, eq(projectTable.clientId, clientTable.id))
        .leftJoin(uploadTable, eq(projectInvoiceTable.fileId, uploadTable.id))
        .where(where)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const rows = await query;

    const invoices: CashflowInvoice[] = await Promise.all(
        rows.map(async (row) => ({
            id: row.id,
            projectId: row.projectId,
            invoiceDate: row.invoiceDate,
            amount: row.amount,
            status: row.status as InvoiceStatusValue,
            file:
                row.fileId && row.fileKey
                    ? {
                          id: row.fileId,
                          url: await storage.getFileUrl({
                              key: row.fileKey,
                              isPublic: false,
                          }),
                      }
                    : null,
            projectName: row.projectName,
            clientId: row.clientId,
            clientName: row.clientName ?? "",
            paidDate:
                row.status === "paid" && row.updatedAt
                    ? row.updatedAt.toISOString()
                    : null,
        }))
    );

    const countQuery = db
        .select({ totalCount: sql<number>`count(${projectInvoiceTable.id})` })
        .from(projectInvoiceTable)
        .innerJoin(
            projectTable,
            eq(projectInvoiceTable.projectId, projectTable.id)
        )
        .where(where);

    const [{ totalCount }] = await countQuery;
    const totalItemsCount = Number(totalCount);

    return {
        invoices,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}
