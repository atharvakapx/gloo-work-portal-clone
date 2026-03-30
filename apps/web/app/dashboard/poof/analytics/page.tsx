"use client";

import { PoofAnalytics } from "@/components/poof/poof-analytics";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import type { Filter } from "@gloo-work-portal/types/api";
import { useMemo, useState } from "react";

export default function PoofAnalyticsPage() {
    const [dateRange, setDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: undefined,
        to: undefined,
    });

    // Build filter object based on date range
    const filter: Filter | undefined = useMemo(() => {
        const conditions = [];

        // Add start date range conditions
        if (dateRange.from) {
            conditions.push({
                field: "startDate",
                operator: "gte" as const,
                value: dateRange.from.toISOString(),
            });
        }

        if (dateRange.to) {
            // Add one day to include the entire end date
            const toDate = new Date(dateRange.to);
            toDate.setDate(toDate.getDate() + 1);
            conditions.push({
                field: "startDate",
                operator: "lt" as const,
                value: toDate.toISOString(),
            });
        }

        // Only return filter if there are conditions
        if (conditions.length === 0) {
            return undefined;
        }

        return {
            conditions,
            logic: "and" as const,
        };
    }, [dateRange]);

    return (
        <div className="h-full max-h-full w-full space-y-8 overflow-auto p-8">
            <div className="flex items-center justify-between">
                <h1 className="text-4xl font-semibold">Poof Analytics</h1>

                {/* Date Filter */}
                <div className="flex items-center gap-3">
                    <DateRangeFilter
                        value={dateRange}
                        onChange={setDateRange}
                        placeholder="Filter by Campaign Period"
                    />
                </div>
            </div>

            <PoofAnalytics filter={filter} />
        </div>
    );
}
