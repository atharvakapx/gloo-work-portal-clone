"use client";

import { CashflowCurrentMonth } from "@/components/cashflow/cashflow-current-month";
import { CashflowMonthlyTrend } from "@/components/cashflow/cashflow-monthly-trend";
import { CashflowSummary } from "@/components/cashflow/cashflow-summary";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import { useCashflowDateRange } from "@/hooks/cashflow/useCashflowDateRange";
import { useCashflowStats } from "@/hooks/cashflow/useCashflowStats";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useMemo, useState } from "react";

export default function CashflowPage() {
    // Default to current year
    const currentYear = new Date().getFullYear();
    const [dateRange, setDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: new Date(currentYear, 0, 1), // January 1
        to: new Date(currentYear, 11, 31), // December 31
    });

    // Get summary and trend data (always use stats for these)
    const {
        data: statsData,
        isLoading: statsLoading,
        isError: statsError,
    } = useCashflowStats();

    // Get date range specific data
    const {
        data: dateRangeData,
        isLoading: dateRangeLoading,
        isError: dateRangeError,
    } = useCashflowDateRange(dateRange.from || null, dateRange.to || null);

    const isLoading = statsLoading || dateRangeLoading;
    const isError = statsError || dateRangeError;

    // Determine which data to use for current month/period
    const periodData = useMemo(() => {
        if (!dateRangeData) {
            // Fallback to stats current month if date range data not available
            return statsData?.currentMonth;
        }
        return dateRangeData;
    }, [dateRangeData, statsData]);

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    if (!statsData) {
        return null;
    }

    return (
        <div className="w-full p-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-8">
                {/* Date Range Selector */}
                <div className="flex items-center justify-between">
                    <h1 className="text-4xl font-semibold">Cashflow Manager</h1>
                    <DateRangeFilter
                        value={dateRange}
                        onChange={setDateRange}
                        placeholder="Select date range"
                    />
                </div>

                <CashflowSummary data={statsData?.summary} />

                {periodData && <CashflowCurrentMonth data={periodData} />}

                <CashflowMonthlyTrend data={statsData?.monthlyTrend} />
            </div>
        </div>
    );
}
