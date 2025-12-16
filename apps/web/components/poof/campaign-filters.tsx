"use client";

import {
    BILLING_STATUS,
    CAMPAIGN_STATUS,
} from "@gloo-work-portal/constants/db";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { Separator } from "@gloo-work-portal/ui/components/separator";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Filter } from "lucide-react";
import { useState } from "react";

export type CampaignFilters = {
    status: string[];
    billingStatus: string[];
};

type CampaignFilterProps = {
    value: CampaignFilters;
    onChange: (filters: CampaignFilters) => void;
};

export function CampaignFilters({ value, onChange }: CampaignFilterProps) {
    const [isOpen, setIsOpen] = useState(false);

    const handleToggle = (
        filterType: keyof CampaignFilters,
        filterValue: string
    ) => {
        const currentValues = value[filterType];
        const newValues = currentValues.includes(filterValue)
            ? currentValues.filter((v) => v !== filterValue)
            : [...currentValues, filterValue];

        onChange({
            ...value,
            [filterType]: newValues,
        });
    };

    const totalActiveFilters = value.status.length + value.billingStatus.length;

    const handleClearAll = () => {
        onChange({
            status: [],
            billingStatus: [],
        });
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-9">
                    <Filter className="mr-2 h-4 w-4" />
                    Filters
                    {totalActiveFilters > 0 && (
                        <Badge
                            variant="secondary"
                            className="ml-2 h-5 min-w-5 rounded-full px-1.5 text-xs"
                        >
                            {totalActiveFilters}
                        </Badge>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="end">
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold">Filters</h4>
                        {totalActiveFilters > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleClearAll}
                                className="h-7 text-xs"
                            >
                                Clear all
                            </Button>
                        )}
                    </div>

                    <Separator />

                    {/* Status Filter */}
                    <div className="space-y-2">
                        <Label className="text-sm font-medium">Status</Label>
                        <div className="space-y-2">
                            {Object.values(CAMPAIGN_STATUS).map((status) => (
                                <div
                                    key={status}
                                    className="flex items-center space-x-2"
                                >
                                    <Checkbox
                                        id={`status-${status}`}
                                        checked={value.status.includes(status)}
                                        onCheckedChange={() =>
                                            handleToggle("status", status)
                                        }
                                    />
                                    <Label
                                        htmlFor={`status-${status}`}
                                        className="cursor-pointer text-sm font-normal"
                                    >
                                        {Capitalize(status.replace("_", " "))}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </div>

                    <Separator />

                    {/* Billing Status Filter */}
                    <div className="space-y-2">
                        <Label className="text-sm font-medium">
                            Billing Status
                        </Label>
                        <div className="space-y-2">
                            {Object.values(BILLING_STATUS).map(
                                (billingStatus) => (
                                    <div
                                        key={billingStatus}
                                        className="flex items-center space-x-2"
                                    >
                                        <Checkbox
                                            id={`billing-${billingStatus}`}
                                            checked={value.billingStatus.includes(
                                                billingStatus
                                            )}
                                            onCheckedChange={() =>
                                                handleToggle(
                                                    "billingStatus",
                                                    billingStatus
                                                )
                                            }
                                        />
                                        <Label
                                            htmlFor={`billing-${billingStatus}`}
                                            className="cursor-pointer text-sm font-normal"
                                        >
                                            {Capitalize(billingStatus)}
                                        </Label>
                                    </div>
                                )
                            )}
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
