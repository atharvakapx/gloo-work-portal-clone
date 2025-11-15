"use client";

import { LeadsAnalytics } from "@/components/leads/leads-analytics";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import type { Filter } from "@gloo-work-portal/types/api";
import { useMemo, useState } from "react";

export default function LeadsAnalyticsPage() {
    const [creationDateRange, setCreationDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: undefined,
        to: undefined,
    });

    const [closeDateRange, setCloseDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: undefined,
        to: undefined,
    });

    const [wonDateRange, setWonDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: undefined,
        to: undefined,
    });

    // Build filter object based on all date ranges
    const filter: Filter | undefined = useMemo(() => {
        const conditions = [];

        // Add creation date range conditions
        if (creationDateRange.from) {
            conditions.push({
                field: "createdAt",
                operator: "gte" as const,
                value: creationDateRange.from.toISOString(),
            });
        }

        if (creationDateRange.to) {
            // Add one day to include the entire end date
            const toDate = new Date(creationDateRange.to);
            toDate.setDate(toDate.getDate() + 1);
            conditions.push({
                field: "createdAt",
                operator: "lt" as const,
                value: toDate.toISOString(),
            });
        }

        // Add estimated close date range conditions
        if (closeDateRange.from) {
            conditions.push({
                field: "estimatedCloseDate",
                operator: "gte" as const,
                value: closeDateRange.from.toISOString(),
            });
        }

        if (closeDateRange.to) {
            // Add one day to include the entire end date
            const toDate = new Date(closeDateRange.to);
            toDate.setDate(toDate.getDate() + 1);
            conditions.push({
                field: "estimatedCloseDate",
                operator: "lt" as const,
                value: toDate.toISOString(),
            });
        }

        // Add won date range conditions
        if (wonDateRange.from) {
            conditions.push({
                field: "wonAt",
                operator: "gte" as const,
                value: wonDateRange.from.toISOString(),
            });
        }

        if (wonDateRange.to) {
            // Add one day to include the entire end date
            const toDate = new Date(wonDateRange.to);
            toDate.setDate(toDate.getDate() + 1);
            conditions.push({
                field: "wonAt",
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
    }, [creationDateRange, closeDateRange, wonDateRange]);

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 items-center justify-between gap-4 border-b p-8">
                <h1 className="text-4xl font-semibold">Analytics</h1>

                {/* Date Filters */}
                <div className="flex flex-wrap items-center justify-end gap-3">
                    <DateRangeFilter
                        value={creationDateRange}
                        onChange={setCreationDateRange}
                        placeholder="Creation Date"
                    />
                    <DateRangeFilter
                        value={closeDateRange}
                        onChange={setCloseDateRange}
                        placeholder="Close Date"
                    />
                    <DateRangeFilter
                        value={wonDateRange}
                        onChange={setWonDateRange}
                        placeholder="Won Date"
                    />
                </div>
            </div>

            <div className="flex-1 overflow-auto p-8 pt-4">
                <LeadsAnalytics filter={filter} />
            </div>
        </>
    );
}
