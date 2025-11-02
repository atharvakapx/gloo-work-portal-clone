import type {
    CashflowCurrentMonthDetails,
    CashflowMonth,
    CashflowPeriodSummary,
} from "@gloo-work-portal/api-types";
import { BILLING_STATUS, USER_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    campaignTable,
    costTable,
    expenseTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { endOfMonth, formatDate, startOfMonth, subMonths } from "date-fns";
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

        const revenue = campaigns.reduce(
            (sum, c) => sum + Number(c.billedAmount),
            0
        );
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
                cost: costTable.cost,
                renewalType: costTable.renewalType,
                isTotal: costTable.isTotal,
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

        const [{ usersCount }] = await db
            .select({
                usersCount: sql<number>`COUNT(DISTINCT ${users.id})`,
            })
            .from(users)
            .where(
                and(eq(users.isDeleted, false), eq(users.type, USER_TYPES.USER))
            );

        const baseCosts = costs.reduce((sum, c) => {
            let monthlyCost = Number(c.cost);

            // Convert annual to monthly
            if (c.renewalType === "annual") {
                monthlyCost /= 12;
            }

            // Multiply by user count if it's a per-member cost
            if (!c.isTotal) {
                monthlyCost *= Number(usersCount);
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

    // ---------- CURRENT MONTH DETAILS ----------
    const latest = monthlyTrend[monthlyTrend.length - 1];
    const currentMonth: CashflowCurrentMonthDetails = {
        month: latest.month,
        revenue: latest.revenue,
        totalCosts: latest.totalCosts,
        netCashflow: latest.netCashflow,
    };

    return {
        currentMonth,
        monthlyTrend: monthlyTrend.reverse(), // latest → oldest
        summary,
    };
}
