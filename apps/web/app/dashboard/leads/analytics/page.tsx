"use client";

import { LeadsAnalytics } from "@/components/leads/leads-analytics";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import type { Filter } from "@gloo-work-portal/types/api";
import { useMemo, useState } from "react";

export default function LeadsAnalyticsPage() {
    const [dateRange, setDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: undefined,
        to: undefined,
    });

    // Build filter object based on date range
    const filter: Filter | undefined = useMemo(() => {
        if (!dateRange.from && !dateRange.to) {
            return undefined;
        }

        const conditions = [];

        if (dateRange.from) {
            conditions.push({
                field: "createdAt",
                operator: "gte" as const,
                value: dateRange.from.toISOString(),
            });
        }

        if (dateRange.to) {
            // Add one day to include the entire end date
            const toDate = new Date(dateRange.to);
            toDate.setDate(toDate.getDate() + 1);
            conditions.push({
                field: "createdAt",
                operator: "lt" as const,
                value: toDate.toISOString(),
            });
        }

        return {
            conditions,
            logic: "and" as const,
        };
    }, [dateRange]);

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Analytics</h1>
                <DateRangeFilter
                    value={dateRange}
                    onChange={setDateRange}
                    placeholder="Filter analytics by date"
                />
            </div>

            <div className="flex-1 overflow-auto p-8 pt-4">
                <LeadsAnalytics filter={filter} />
            </div>
        </>
    );
}
