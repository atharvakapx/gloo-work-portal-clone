"use client";

import { LeadsFilter, type LeadFilters } from "@/components/leads/leads-filter";
import { RenderArchivedLeads } from "@/components/leads/render-archived-leads";
import type { Filter } from "@gloo-work-portal/types/api";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { useMemo, useState } from "react";

export default function ArchivedLeadsPage() {
    const currentYear = new Date().getFullYear();

    // Generate year options (current year and 4 previous years)
    const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - i);

    const [selectedYear, setSelectedYear] = useState<string>(
        currentYear.toString()
    );

    const [fieldFilters, setFieldFilters] = useState<LeadFilters>({
        status: [],
        classification: [],
        type: [],
        confidence: [],
    });

    // Build filter object combining year filter and field filters
    const filter: Filter | undefined = useMemo(() => {
        const conditions = [];

        // Add year filter for creation date
        const yearStart = new Date(Number(selectedYear), 0, 1);
        const yearEnd = new Date(Number(selectedYear), 11, 31, 23, 59, 59);

        conditions.push({
            field: "createdAt",
            operator: "gte" as const,
            value: yearStart.toISOString(),
        });

        conditions.push({
            field: "createdAt",
            operator: "lte" as const,
            value: yearEnd.toISOString(),
        });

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

        return {
            conditions,
            logic: "and" as const,
        };
    }, [selectedYear, fieldFilters]);

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 flex w-full shrink-0 items-center justify-between border-b p-8 backdrop-blur-sm">
                {/* Title */}
                <div className="flex w-full justify-between">
                    <h1 className="text-4xl font-semibold">Archived Leads</h1>
                </div>

                {/* Filters */}
                <div className="flex items-center gap-4">
                    {/* Year Filter - positioned like ViewToggle */}
                    <Select
                        value={selectedYear}
                        onValueChange={setSelectedYear}
                    >
                        <SelectTrigger className="w-32">
                            <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                            {yearOptions.map((year) => (
                                <SelectItem key={year} value={year.toString()}>
                                    {year}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {/* Field Filters - positioned like other filters */}
                    <div className="flex items-center gap-3">
                        <LeadsFilter
                            value={fieldFilters}
                            onChange={setFieldFilters}
                        />
                    </div>
                </div>
            </div>

            <div className="h-full flex-1 overflow-auto">
                <div className="p-8 pt-4">
                    <RenderArchivedLeads filter={filter} />
                </div>
            </div>
        </>
    );
}
