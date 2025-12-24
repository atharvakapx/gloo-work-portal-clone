import type {
    CashflowCurrentMonthDetails,
    CashflowMonth,
    CashflowPeriodSummary,
} from "@gloo-work-portal/api-types";
import { BILLING_STATUS, RENEWAL_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    campaignTable,
    costTable,
    expenseTable,
    projectTable,
} from "@gloo-work-portal/db/schemas";
import {
    endOfMonth,
    formatDate,
    parse,
    startOfMonth,
    subMonths,
} from "date-fns";
import { and, between, eq, sql } from "drizzle-orm";

export async function getCashflowStats() {
    const now = new Date();
    const months: { start: Date; end: Date; label: string }[] = [];

    // Generate last 12 months (including current)
    for (let i = 11; i >= 0; i--) {
        const date = subMonths(now, i);
        months.push({
            start: startOfMonth(date),
            end: endOfMonth(date),
            label: formatDate(date, "MMM-yyyy"),
        });
    }

    const monthlyTrend: CashflowMonth[] = [];

    for (const { start, end, label } of months) {
        // ---------- REVENUE ----------
        const campaigns = await db
            .select({
                billedAmount: campaignTable.billedAmount,
                spentAmount: campaignTable.spentAmount,
            })
            .from(campaignTable)
            .where(
                and(
                    eq(campaignTable.isDeleted, false),
                    eq(campaignTable.billingStatus, BILLING_STATUS.PAID),
                    between(
                        campaignTable.endDate,
                        start.toISOString(),
                        end.toISOString()
                    )
                )
            );

        const campaignRevenue = campaigns.reduce(
            (sum, c) => sum + Number(c.billedAmount),
            0
        );

        // Get project revenue for projects starting in this month
        const projects = await db
            .select({
                revenue: projectTable.revenue,
            })
            .from(projectTable)
            .where(
                and(
                    eq(projectTable.isDeleted, false),
                    between(
                        projectTable.startDate,
                        start.toISOString(),
                        end.toISOString()
                    )
                )
            );

        const projectRevenue = projects.reduce(
            (sum, p) => sum + (p.revenue ? Number(p.revenue) : 0),
            0
        );

        const revenue = campaignRevenue + projectRevenue;
        const campaignSpend = campaigns.reduce(
            (sum, c) => sum + Number(c.spentAmount),
            0
        );

        // ---------- EXPENSES ----------
        const [{ totalExpenses }] = await db
            .select({
                totalExpenses: sql<number>`COALESCE(SUM(${expenseTable.totalAmount}), 0)`,
            })
            .from(expenseTable)
            .where(
                and(
                    eq(expenseTable.isPaid, true),
                    between(expenseTable.paidOn, start, end)
                )
            );

        // ---------- COSTS ----------
        const costs = await db
            .select({
                totalCosts: costTable.totalCost,
                renewalType: costTable.renewalType,
            })
            .from(costTable)
            .where(
                and(
                    eq(costTable.isDeleted, false),
                    between(
                        costTable.renewalDate,
                        start.toISOString(),
                        end.toISOString()
                    )
                )
            );

        const baseCosts = costs.reduce((sum, c) => {
            let monthlyCost = Number(c.totalCosts);

            // Convert annual to monthly
            if (c.renewalType === RENEWAL_TYPES.ANNUAL) {
                monthlyCost /= 12;
            }

            return sum + monthlyCost;
        }, 0);

        // ---------- AGGREGATE ----------
        const totalCosts = baseCosts + campaignSpend + Number(totalExpenses);
        const netCashflow = revenue - totalCosts;

        monthlyTrend.push({
            month: label,
            revenue,
            totalCosts,
            netCashflow,
        });
    }

    // ---------- SUMMARIES ----------
    const sumNet = (n: number) =>
        monthlyTrend.slice(-n).reduce((sum, m) => sum + m.netCashflow, 0);

    const summary: CashflowPeriodSummary = {
        last1Month: sumNet(1),
        last3Months: sumNet(3),
        last6Months: sumNet(6),
        last12Months: sumNet(12),
    };

    // ---------- CURRENT MONTH DETAILS (with breakdown) ----------
    const currentMonthDate = months[months.length - 1];
    const { start, end, label } = currentMonthDate;

    // Get current month revenue
    const currentCampaigns = await db
        .select({
            billedAmount: campaignTable.billedAmount,
            spentAmount: campaignTable.spentAmount,
        })
        .from(campaignTable)
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                eq(campaignTable.billingStatus, BILLING_STATUS.PAID),
                between(
                    campaignTable.endDate,
                    start.toISOString(),
                    end.toISOString()
                )
            )
        );

    const currentCampaignRevenue = currentCampaigns.reduce(
        (sum, c) => sum + Number(c.billedAmount),
        0
    );

    // Get current month project revenue
    const currentProjects = await db
        .select({
            revenue: projectTable.revenue,
        })
        .from(projectTable)
        .where(
            and(
                eq(projectTable.isDeleted, false),
                between(
                    projectTable.startDate,
                    start.toISOString(),
                    end.toISOString()
                )
            )
        );

    const currentProjectRevenue = currentProjects.reduce(
        (sum, p) => sum + (p.revenue ? Number(p.revenue) : 0),
        0
    );

    const currentRevenue = currentCampaignRevenue + currentProjectRevenue;
    const currentCampaignSpend = currentCampaigns.reduce(
        (sum, c) => sum + Number(c.spentAmount),
        0
    );

    // Get current month expenses
    const [{ currentExpenses }] = await db
        .select({
            currentExpenses: sql<number>`COALESCE(SUM(${expenseTable.totalAmount}), 0)`,
        })
        .from(expenseTable)
        .where(
            and(
                eq(expenseTable.isPaid, true),
                between(expenseTable.paidOn, start, end)
            )
        );

    // Get current month costs
    const currentCostsList = await db
        .select({
            totalCosts: costTable.totalCost,
            renewalType: costTable.renewalType,
        })
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                between(
                    costTable.renewalDate,
                    start.toISOString(),
                    end.toISOString()
                )
            )
        );

    const currentCosts = currentCostsList.reduce((sum, c) => {
        let monthlyCost = Number(c.totalCosts);
        // Convert annual to monthly
        if (c.renewalType === RENEWAL_TYPES.ANNUAL) {
            monthlyCost /= 12;
        }
        return sum + monthlyCost;
    }, 0);

    const currentTotalCosts =
        currentCosts + currentCampaignSpend + Number(currentExpenses);
    const currentNetCashflow = currentRevenue - currentTotalCosts;

    const currentMonth: CashflowCurrentMonthDetails = {
        month: label,
        revenue: currentRevenue,
        campaignRevenue: currentCampaignRevenue,
        projectRevenue: currentProjectRevenue,
        expenses: Number(currentExpenses),
        costs: currentCosts,
        campaignSpend: currentCampaignSpend,
        totalCosts: currentTotalCosts,
        netCashflow: currentNetCashflow,
    };

    return {
        currentMonth,
        monthlyTrend: monthlyTrend.reverse(), // latest → oldest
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

    // ---------- REVENUE ----------
    const campaigns = await db
        .select({
            billedAmount: campaignTable.billedAmount,
            spentAmount: campaignTable.spentAmount,
        })
        .from(campaignTable)
        .where(
            and(
                eq(campaignTable.isDeleted, false),
                eq(campaignTable.billingStatus, BILLING_STATUS.PAID),
                between(
                    campaignTable.endDate,
                    start.toISOString(),
                    end.toISOString()
                )
            )
        );

    const campaignRevenue = campaigns.reduce(
        (sum, c) => sum + Number(c.billedAmount),
        0
    );

    // Get project revenue for projects starting in this month
    const projects = await db
        .select({
            revenue: projectTable.revenue,
        })
        .from(projectTable)
        .where(
            and(
                eq(projectTable.isDeleted, false),
                between(
                    projectTable.startDate,
                    start.toISOString(),
                    end.toISOString()
                )
            )
        );

    const projectRevenue = projects.reduce(
        (sum, p) => sum + (p.revenue ? Number(p.revenue) : 0),
        0
    );

    const revenue = campaignRevenue + projectRevenue;
    const campaignSpend = campaigns.reduce(
        (sum, c) => sum + Number(c.spentAmount),
        0
    );

    // ---------- EXPENSES ----------
    const [{ totalExpenses }] = await db
        .select({
            totalExpenses: sql<number>`COALESCE(SUM(${expenseTable.totalAmount}), 0)`,
        })
        .from(expenseTable)
        .where(
            and(
                eq(expenseTable.isPaid, true),
                between(expenseTable.paidOn, start, end)
            )
        );

    // ---------- COSTS ----------
    const costs = await db
        .select({
            totalCosts: costTable.totalCost,
            renewalType: costTable.renewalType,
        })
        .from(costTable)
        .where(
            and(
                eq(costTable.isDeleted, false),
                between(
                    costTable.renewalDate,
                    start.toISOString(),
                    end.toISOString()
                )
            )
        );

    const baseCosts = costs.reduce((sum, c) => {
        let monthlyCost = Number(c.totalCosts);

        // Convert annual to monthly
        if (c.renewalType === RENEWAL_TYPES.ANNUAL) {
            monthlyCost /= 12;
        }

        return sum + monthlyCost;
    }, 0);

    // ---------- AGGREGATE ----------
    const totalCosts = baseCosts + campaignSpend + Number(totalExpenses);
    const netCashflow = revenue - totalCosts;

    return {
        month,
        revenue,
        campaignRevenue,
        projectRevenue,
        expenses: Number(totalExpenses),
        costs: baseCosts,
        campaignSpend,
        totalCosts,
        netCashflow,
    };
}
