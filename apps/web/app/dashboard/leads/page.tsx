"use client";

import { CreateLead } from "@/components/leads/create-lead";
import { LeadsFilter, type LeadFilters } from "@/components/leads/leads-filter";
import { LeadsTable } from "@/components/leads/leads-table";
import { RenderLeads } from "@/components/leads/render-leads";
import { ViewToggle } from "@/components/leads/view-toggle";
import { DateRangeFilter } from "@/components/shared/date-range-filter";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import type { Filter } from "@gloo-work-portal/types/api";
import { Input } from "@gloo-work-portal/ui/components/input";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { parseAsStringEnum, useQueryState } from "nuqs";
import { useMemo, useState } from "react";

type ViewType = "kanban" | "table";

export default function LeadsPage() {
    const [view, setView] = useQueryState(
        "view",
        parseAsStringEnum<ViewType>(["kanban", "table"]).withDefault("kanban")
    );

    const [searchInput, setSearchInput] = useState("");
    const debouncedSearchInput = useDebounce(searchInput, 250);

    const currentYearStart = new Date(new Date().getFullYear(), 0, 1);
    const currentYearEnd = new Date(new Date().getFullYear(), 11, 31);

    const [creationDateRange, setCreationDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: currentYearStart,
        to: currentYearEnd,
    });

    const [closeDateRange, setCloseDateRange] = useState<{
        from: Date | undefined;
        to: Date | undefined;
    }>({
        from: currentYearStart,
        to: currentYearEnd,
    });

    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const isSalesAdmin = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.SALES_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

    const [fieldFilters, setFieldFilters] = useState<LeadFilters>({
        status: [],
        classification: [],
        type: [],
        confidence: [],
    });

    // Build filter object combining date ranges and field filters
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

        // Add field filter conditions
        if (fieldFilters.status.length > 0) {
            conditions.push({
                field: "status",
                operator: "in" as const,
                value: fieldFilters.status,
            });
        }

        if (fieldFilters.classification.length > 0) {
            conditions.push({
                field: "classification",
                operator: "in" as const,
                value: fieldFilters.classification,
            });
        }

        if (fieldFilters.type.length > 0) {
            conditions.push({
                field: "type",
                operator: "in" as const,
                value: fieldFilters.type,
            });
        }

        if (fieldFilters.confidence.length > 0) {
            conditions.push({
                field: "confidence",
                operator: "in" as const,
                value: fieldFilters.confidence,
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
    }, [creationDateRange, closeDateRange, fieldFilters]);

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                {/* Title and Add Button */}
                <div className="flex w-full justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Leads</h1>
                    {isSalesAdmin && (
                        <div className="flex items-center gap-4">
                            <CreateLead />
                        </div>
                    )}
                </div>

                {/* View Toggle, Search, and Filters */}
                <div className="flex w-full items-center justify-between gap-4 px-8 pb-6">
                    <ViewToggle view={view} onViewChange={setView} />

                    <div className="flex items-end gap-3">
                        <LeadsFilter
                            value={fieldFilters}
                            onChange={setFieldFilters}
                        />

                        <DateRangeFilter
                            value={creationDateRange}
                            onChange={setCreationDateRange}
                            placeholder="Lead Entry"
                            label="Lead Entry"
                        />

                        <DateRangeFilter
                            value={closeDateRange}
                            onChange={setCloseDateRange}
                            placeholder="Close Date"
                            label="Close Date"
                        />

                        {view === "table" && (
                            <div className="flex w-full max-w-80 items-center gap-2">
                                <Search size={20} className="translate-x-10" />
                                <Input
                                    value={searchInput}
                                    onChange={(e) =>
                                        setSearchInput(e.target.value)
                                    }
                                    className="w-full pl-10"
                                    placeholder="Search by project or company name"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="h-full flex-1 overflow-auto">
                {view === "kanban" ? (
                    <div className="p-8 pt-4">
                        <RenderLeads filter={filter} isAdmin={isSalesAdmin} />
                    </div>
                ) : (
                    <LeadsTable
                        searchInput={debouncedSearchInput}
                        filter={filter}
                    />
                )}
            </div>
        </>
    );
}
