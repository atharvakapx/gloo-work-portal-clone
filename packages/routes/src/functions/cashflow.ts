import type {
    CashflowCurrentMonthDetails,
    CashflowMonth,
    CashflowPeriodSummary,
} from "@gloo-work-portal/api-types";
import {
    POOF_PROFIT_TYPES,
    PROJECT_TYPE,
    RENEWAL_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    campaignTable,
    costTable,
    expenseTable,
    projectInvoiceTable,
    projectTable,
} from "@gloo-work-portal/db/schemas";
import { getInclusiveMonthCount } from "@gloo-work-portal/utils/date";
import {
    addMonths,
    differenceInMonths,
    endOfMonth,
    formatDate,
    parse,
    startOfMonth,
} from "date-fns";
import { and, between, eq, sql } from "drizzle-orm";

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
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                // Campaign must overlap with this month
                sql`${campaignTable.startDate}::date <= ${monthEnd.toISOString().split("T")[0]}::date`,
                sql`${campaignTable.endDate}::date >= ${monthStart.toISOString().split("T")[0]}::date`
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
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                sql`${campaignTable.startDate}::date <= ${monthEnd.toISOString().split("T")[0]}::date`,
                sql`${campaignTable.endDate}::date >= ${monthStart.toISOString().split("T")[0]}::date`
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
                    monthStart.toISOString().split("T")[0],
                    monthEnd.toISOString().split("T")[0]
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
            isPaid: projectInvoiceTable.isPaid,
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
                    monthStart.toISOString().split("T")[0],
                    monthEnd.toISOString().split("T")[0]
                )
            )
        );

    let paidInvoices = 0;
    let unpaidInvoices = 0;

    for (const inv of invoices) {
        if (inv.isPaid) {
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
                    monthStart.toISOString().split("T")[0],
                    monthEnd.toISOString().split("T")[0]
                )
            )
        );

    return Number(result.total);
}

/**
 * Get costs for a month:
 * - Monthly renewal: Cost appears every month
 * - Annual renewal: Cost appears ONLY in renewal month (NOT divided)
 */
async function getCostsForMonth(
    monthStart: Date,
    monthEnd: Date
): Promise<number> {
    // Monthly costs - all monthly costs apply to every month
    const [monthlyResult] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${costTable.totalCost}), 0)`,
        })
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.renewalType, RENEWAL_TYPES.MONTHLY)
            )
        );

    // Annual costs - only if renewal date falls in this month
    const [annualResult] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${costTable.totalCost}), 0)`,
        })
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.renewalType, RENEWAL_TYPES.ANNUAL),
                between(
                    costTable.renewalDate,
                    monthStart.toISOString().split("T")[0],
                    monthEnd.toISOString().split("T")[0]
                )
            )
        );

    return Number(monthlyResult.total) + Number(annualResult.total);
}

/**
 * Get cashflow details for a specific month.
 */
async function getMonthDetails(
    start: Date,
    end: Date,
    label: string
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
        getCampaignRevenueForMonth(start, end),
        getProjectRevenueForMonth(start, end),
        getProjectRevenueByTypeForDateRange(start, end),
        getExpensesForMonth(start, end),
        getCostsForMonth(start, end),
        getCampaignCostsForMonth(start, end),
        getInvoiceTotalsForMonth(start, end),
    ]);

    const revenue = campaignRevenue + projectRevenue;
    const totalCosts = expenses + costs + proofTrackerCosts;
    const netCashflow = revenue - totalCosts;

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

export async function getCashflowStats() {
    const now = new Date();
    const months: { start: Date; end: Date; label: string }[] = [];

    // Generate next 12 months (including current)
    for (let i = 0; i < 12; i++) {
        const date = addMonths(now, i);
        months.push({
            start: startOfMonth(date),
            end: endOfMonth(date),
            label: formatDate(date, "MMM-yyyy"),
        });
    }

    // Get monthly trend data
    const monthlyTrendPromises = months.map(async ({ start, end, label }) => {
        const details = await getMonthDetails(start, end, label);
        return {
            month: label,
            revenue: details.revenue,
            totalCosts: details.totalCosts,
            netCashflow: details.netCashflow,
            paidInvoices: details.paidInvoices,
            unpaidInvoices: details.unpaidInvoices,
        } as CashflowMonth;
    });

    const monthlyTrend = await Promise.all(monthlyTrendPromises);

    // ---------- SUMMARIES (next N months) ----------
    const sumNet = (n: number) =>
        monthlyTrend.slice(0, n).reduce((sum, m) => sum + m.netCashflow, 0);

    const summary: CashflowPeriodSummary = {
        next1Month: sumNet(1),
        next3Months: sumNet(3),
        next6Months: sumNet(6),
        next12Months: sumNet(12),
    };

    // ---------- CURRENT MONTH DETAILS (with breakdown) ----------
    const currentMonthDate = months[0];
    const currentMonth = await getMonthDetails(
        currentMonthDate.start,
        currentMonthDate.end,
        currentMonthDate.label
    );

    return {
        currentMonth,
        monthlyTrend, // current → future (already in correct order)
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
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                sql`${campaignTable.startDate}::date <= ${endDate.toISOString().split("T")[0]}::date`,
                sql`${campaignTable.endDate}::date >= ${startDate.toISOString().split("T")[0]}::date`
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
            rangeStart.toISOString().split("T")[0],
            rangeEnd.toISOString().split("T")[0]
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
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                sql`${campaignTable.startDate}::date <= ${endDate.toISOString().split("T")[0]}::date`,
                sql`${campaignTable.endDate}::date >= ${startDate.toISOString().split("T")[0]}::date`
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
            rangeStart.toISOString().split("T")[0],
            rangeEnd.toISOString().split("T")[0]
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
                    startDate.toISOString().split("T")[0],
                    endDate.toISOString().split("T")[0]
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
                    startDate.toISOString().split("T")[0],
                    endDate.toISOString().split("T")[0]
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
            isPaid: projectInvoiceTable.isPaid,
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
                    startDate.toISOString().split("T")[0],
                    endDate.toISOString().split("T")[0]
                )
            )
        );

    let paidInvoices = 0;
    let unpaidInvoices = 0;

    for (const inv of invoices) {
        if (inv.isPaid) {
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
                    startDate.toISOString().split("T")[0],
                    endDate.toISOString().split("T")[0]
                )
            )
        );

    return Number(result.total);
}

/**
 * Get costs for a date range:
 * - Monthly renewal: Calculate number of months in range, multiply by monthly cost
 * - Annual renewal: Check if renewal date falls within range, include full cost if yes
 */
async function getCostsForDateRange(
    startDate: Date,
    endDate: Date
): Promise<number> {
    // Monthly costs - calculate number of months in range
    const [monthlyResult] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${costTable.totalCost}), 0)`.as(
                "total"
            ),
        })
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.renewalType, RENEWAL_TYPES.MONTHLY)
            )
        );

    const monthsInRange = differenceInMonths(endDate, startDate) + 1;
    const monthlyCosts = Number(monthlyResult.total) * monthsInRange;

    // Annual costs - only if renewal date falls within range
    const [annualResult] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${costTable.totalCost}), 0)`.as(
                "total"
            ),
        })
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                eq(costTable.renewalType, RENEWAL_TYPES.ANNUAL),
                between(
                    costTable.renewalDate,
                    startDate.toISOString().split("T")[0],
                    endDate.toISOString().split("T")[0]
                )
            )
        );

    return monthlyCosts + Number(annualResult.total);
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

    const revenue = campaignRevenue + projectRevenue;
    const totalCosts = expenses + costs + proofTrackerCosts;
    const netCashflow = revenue - totalCosts;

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
