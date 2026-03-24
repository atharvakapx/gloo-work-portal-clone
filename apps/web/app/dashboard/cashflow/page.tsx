"use client";

import { CashflowCurrentMonth } from "@/components/cashflow/cashflow-current-month";
import { CashflowMonthlyTrend } from "@/components/cashflow/cashflow-monthly-trend";
import { CashflowSummary } from "@/components/cashflow/cashflow-summary";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import { useCashflowDateRange } from "@/hooks/cashflow/useCashflowDateRange";
import { useCashflowStats } from "@/hooks/cashflow/useCashflowStats";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { useEffect, useMemo, useRef, useState } from "react";

const currentYear = new Date().getFullYear();
const START_YEAR = 2021;
const END_YEAR = currentYear + 5;
const YEAR_OPTIONS = Array.from(
    { length: END_YEAR - START_YEAR + 1 },
    (_, i) => START_YEAR + i
);

export default function CashflowPage() {
    const trendRef = useRef<HTMLDivElement>(null);
    const [selectedYear, setSelectedYear] = useState<number | undefined>(
        undefined
    );
    const [hasInitialData, setHasInitialData] = useState(false);
    const [dateRange, setDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: new Date(currentYear, 0, 1),
        to: new Date(currentYear, 11, 31),
    });

    // Get summary and trend data, optionally filtered by year
    const {
        data: statsData,
        isLoading: statsLoading,
        isError: statsError,
    } = useCashflowStats(selectedYear);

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

    // Track when we first get data so we only show full-page loading on initial load
    useEffect(() => {
        if (statsData && !hasInitialData) {
            setHasInitialData(true);
        }
    }, [statsData, hasInitialData]);

    // Scroll back to trend section after data reloads from year change
    useEffect(() => {
        if (statsData && hasInitialData && selectedYear !== undefined) {
            trendRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [statsData, hasInitialData, selectedYear]);

    const handleYearChange = (value: string) => {
        if (value === "default") {
            setSelectedYear(undefined);
            setDateRange({
                from: new Date(currentYear, 0, 1),
                to: new Date(currentYear, 11, 31),
            });
        } else {
            const year = Number(value);
            setSelectedYear(year);
            setDateRange({
                from: new Date(year, 0, 1),
                to: new Date(year, 11, 31),
            });
        }
    };

    // Only show full-page loading on initial load, not on year change
    if (isLoading && !hasInitialData) {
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
                {/* Header */}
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

                {/* Year selector + Monthly trend table */}
                <div ref={trendRef} className="flex items-center justify-end">
                    <Select
                        value={selectedYear ? String(selectedYear) : "default"}
                        onValueChange={handleYearChange}
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="max-h-60 overflow-y-auto">
                            <SelectItem value="default">
                                Rolling 12 Months
                            </SelectItem>
                            {YEAR_OPTIONS.map((year) => (
                                <SelectItem key={year} value={year.toString()}>
                                    {year}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <CashflowMonthlyTrend data={statsData?.monthlyTrend} />
            </div>
        </div>
    );
}
