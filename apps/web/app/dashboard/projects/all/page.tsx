"use client";

import { ClientSelector } from "@/components/projects/client-selector";
import { ProjectsPage } from "@/components/projects/projects-page";
import { StatusToggle } from "@/components/projects/status-toggle";
import { ViewToggle } from "@/components/projects/view-toggle";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import type { Filter } from "@gloo-work-portal/types/api";
import { type ProjectStatusValue } from "@gloo-work-portal/types/db";
import { Input } from "@gloo-work-portal/ui/components/input";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { parseAsString, parseAsStringEnum, useQueryState } from "nuqs";
import { useMemo, useState } from "react";

type ViewType = "grid" | "list";

export default function AllProjectsPage() {
    const [input, setInput] = useState("");
    const [view, setView] = useQueryState(
        "view",
        parseAsStringEnum<ViewType>(["grid", "list"]).withDefault("grid")
    );
    const [statusTab, setStatusTab] = useQueryState(
        "status",
        parseAsStringEnum<ProjectStatusValue>([
            "active",
            "completed",
        ]).withDefault("active")
    );
    const [clientId, setClientId] = useQueryState("clientId", parseAsString);

    const [startDateRange, setStartDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: undefined,
        to: undefined,
    });

    const [endDateRange, setEndDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: undefined,
        to: undefined,
    });

    const debouncedInput = useDebounce(input, 250);

    // Build filter object based on client and date ranges
    const filter: Filter | undefined = useMemo(() => {
        const conditions = [];

        // Add client filter
        if (clientId) {
            conditions.push({
                field: "clientId",
                operator: "eq" as const,
                value: clientId,
            });
        }

        // Add start date range conditions
        if (startDateRange.from) {
            conditions.push({
                field: "startDate",
                operator: "gte" as const,
                value: startDateRange.from.toISOString(),
            });
        }

        if (startDateRange.to) {
            const toDate = new Date(startDateRange.to);
            toDate.setDate(toDate.getDate() + 1);
            conditions.push({
                field: "startDate",
                operator: "lt" as const,
                value: toDate.toISOString(),
            });
        }

        // Add end date range conditions
        if (endDateRange.from) {
            conditions.push({
                field: "endDate",
                operator: "gte" as const,
                value: endDateRange.from.toISOString(),
            });
        }

        if (endDateRange.to) {
            const toDate = new Date(endDateRange.to);
            toDate.setDate(toDate.getDate() + 1);
            conditions.push({
                field: "endDate",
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
    }, [clientId, startDateRange, endDateRange]);

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                {/* Title */}
                <div className="flex w-full items-center justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">All Projects</h1>

                    <div className="flex w-full max-w-80 items-center gap-2">
                        <Search size={20} className="translate-x-10" />
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="w-full pl-10"
                            placeholder="Search by title"
                        />
                    </div>
                </div>

                {/* Filters */}
                <div className="flex w-full items-center justify-between gap-4 px-8 pb-6">
                    {/*  Status, View Toggle, and Search */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <StatusToggle
                                status={statusTab}
                                onStatusChange={setStatusTab}
                            />
                            <ViewToggle view={view} onViewChange={setView} />
                        </div>
                    </div>

                    {/* Client and Date Filters */}
                    <div className="flex flex-wrap items-center gap-3">
                        <ClientSelector
                            value={clientId}
                            onChange={setClientId}
                            placeholder="Select client"
                        />
                        <DateRangeFilter
                            value={startDateRange}
                            onChange={setStartDateRange}
                            placeholder="Start Date"
                        />
                        <DateRangeFilter
                            value={endDateRange}
                            onChange={setEndDateRange}
                            placeholder="End Date"
                        />
                    </div>
                </div>
            </div>

            <ProjectsPage
                searchInput={debouncedInput}
                viewMode={view}
                filter={filter}
            />
        </>
    );
}
