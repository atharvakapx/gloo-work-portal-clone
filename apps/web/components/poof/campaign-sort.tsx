"use client";

import type { Sort } from "@gloo-work-portal/types/api";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { ArrowUpDown } from "lucide-react";

type CampaignSortProps = {
    value?: Sort;
    onChange: (sort: Sort | undefined) => void;
};

const SORT_OPTIONS = [
    { value: "billedAmount", label: "Billed Amount" },
    { value: "spentAmount", label: "Spent Amount" },
    { value: "poofProfitAmount", label: "POOF Target" },
    { value: "startDate", label: "Start Date" },
    { value: "endDate", label: "End Date" },
] as const;

export function CampaignSort({ value, onChange }: CampaignSortProps) {
    const handleSortChange = (sortBy: string) => {
        if (!sortBy || sortBy === "none") {
            onChange(undefined);
            return;
        }

        // Toggle between asc and desc if same field
        if (value?.by === sortBy) {
            onChange({
                by: sortBy,
                value: value.value === "asc" ? "desc" : "asc",
            });
        } else {
            onChange({
                by: sortBy,
                value: "desc",
            });
        }
    };

    const currentSortLabel = value?.by
        ? SORT_OPTIONS.find((opt) => opt.value === value.by)?.label
        : "Sort by";

    return (
        <Select value={value?.by || "none"} onValueChange={handleSortChange}>
            <SelectTrigger className="h-9 w-[180px]">
                <div className="flex items-center gap-2">
                    <ArrowUpDown className="h-4 w-4" />
                    <SelectValue placeholder="Sort by">
                        {value?.by
                            ? `${currentSortLabel} (${value.value === "asc" ? "↑" : "↓"})`
                            : "Sort by"}
                    </SelectValue>
                </div>
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
