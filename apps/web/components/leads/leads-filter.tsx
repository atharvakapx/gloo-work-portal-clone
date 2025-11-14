"use client";

import {
    LEAD_CLASSIFICATION,
    LEAD_STATUS,
    LEAD_TYPE,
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
import { Filter, X } from "lucide-react";
import { useState } from "react";

export type LeadFilters = {
    status: string[];
    classification: string[];
    type: string[];
    confidence: number[];
};

type LeadFilterProps = {
    value: LeadFilters;
    onChange: (filters: LeadFilters) => void;
};

const CONFIDENCE_VALUES = [25, 50, 75, 100];

export function LeadsFilter({ value, onChange }: LeadFilterProps) {
    const [isOpen, setIsOpen] = useState(false);

    const handleToggle = (
        filterType: keyof LeadFilters,
        filterValue: string | number
    ) => {
        const currentValues = value[filterType] as (string | number)[];
        const newValues = currentValues.includes(filterValue)
            ? currentValues.filter((v) => v !== filterValue)
            : [...currentValues, filterValue];

        onChange({
            ...value,
            [filterType]: newValues,
        });
    };

    const handleClearAll = () => {
        onChange({
            status: [],
            classification: [],
            type: [],
            confidence: [],
        });
    };

    const handleClearCategory = (category: keyof LeadFilters) => {
        onChange({
            ...value,
            [category]: [],
        });
    };

    const activeFilterCount =
        value.status.length +
        value.classification.length +
        value.type.length +
        value.confidence.length;

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className="relative h-10 justify-start text-left font-normal"
                >
                    <Filter className="mr-2 size-4" />
                    Filters
                    {activeFilterCount > 0 && (
                        <Badge
                            variant="secondary"
                            className="ml-2 rounded-full px-2 py-0.5 text-xs"
                        >
                            {activeFilterCount}
                        </Badge>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="start">
                <div className="flex items-center justify-between p-4">
                    <h4 className="font-semibold">Filter Leads</h4>
                    {activeFilterCount > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleClearAll}
                            className="h-8 px-2 text-xs"
                        >
                            Clear all
                        </Button>
                    )}
                </div>

                <Separator />

                <div className="max-h-[400px] overflow-y-auto p-4">
                    {/* Status Filter */}
                    <div className="mb-4">
                        <div className="mb-2 flex items-center justify-between">
                            <Label className="text-sm font-semibold">
                                Status
                            </Label>
                            {value.status.length > 0 && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                        handleClearCategory("status")
                                    }
                                    className="h-6 px-2 text-xs"
                                >
                                    <X className="mr-1 size-3" />
                                    Clear
                                </Button>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {Object.values(LEAD_STATUS).map((val) => (
                                <div
                                    key={val}
                                    className="flex items-center space-x-2"
                                >
                                    <Checkbox
                                        id={`status-${val}`}
                                        checked={value.status.includes(val)}
                                        onCheckedChange={() =>
                                            handleToggle("status", val)
                                        }
                                    />
                                    <Label
                                        htmlFor={`status-${val}`}
                                        className="text-sm font-normal"
                                    >
                                        {Capitalize(val)}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </div>

                    <Separator className="my-4" />

                    {/* Classification Filter */}
                    <div className="mb-4">
                        <div className="mb-2 flex items-center justify-between">
                            <Label className="text-sm font-semibold">
                                Classification
                            </Label>
                            {value.classification.length > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        handleClearCategory("classification")
                                    }
                                    className="h-6 px-2 text-xs"
                                >
                                    <X className="mr-1 size-3" />
                                    Clear
                                </Button>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {Object.values(LEAD_CLASSIFICATION).map((val) => (
                                <div
                                    key={val}
                                    className="flex items-center space-x-2"
                                >
                                    <Checkbox
                                        id={`classification-${val}`}
                                        checked={value.classification.includes(
                                            val
                                        )}
                                        onCheckedChange={() =>
                                            handleToggle("classification", val)
                                        }
                                    />
                                    <Label
                                        htmlFor={`classification-${val}`}
                                        className="text-sm font-normal"
                                    >
                                        {Capitalize(val)}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </div>

                    <Separator className="my-4" />

                    {/* Type Filter */}
                    <div className="mb-4">
                        <div className="mb-2 flex items-center justify-between">
                            <Label className="text-sm font-semibold">
                                Type
                            </Label>
                            {value.type.length > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleClearCategory("type")}
                                    className="h-6 px-2 text-xs"
                                >
                                    <X className="mr-1 size-3" />
                                    Clear
                                </Button>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {Object.values(LEAD_TYPE).map((val) => (
                                <div
                                    key={val}
                                    className="flex items-center space-x-2"
                                >
                                    <Checkbox
                                        id={`type-${val}`}
                                        checked={value.type.includes(val)}
                                        onCheckedChange={() =>
                                            handleToggle("type", val)
                                        }
                                    />
                                    <Label
                                        htmlFor={`type-${val}`}
                                        className="text-sm font-normal"
                                    >
                                        {Capitalize(val)}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </div>

                    <Separator className="my-4" />

                    {/* Confidence Filter */}
                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <Label className="text-sm font-semibold">
                                Confidence Level
                            </Label>
                            {value.confidence.length > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        handleClearCategory("confidence")
                                    }
                                    className="h-6 px-2 text-xs"
                                >
                                    <X className="mr-1 size-3" />
                                    Clear
                                </Button>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {CONFIDENCE_VALUES.map((conf) => (
                                <div
                                    key={conf}
                                    className="flex items-center space-x-2"
                                >
                                    <Checkbox
                                        id={`confidence-${conf}`}
                                        checked={value.confidence.includes(
                                            conf
                                        )}
                                        onCheckedChange={() =>
                                            handleToggle("confidence", conf)
                                        }
                                    />
                                    <Label
                                        htmlFor={`confidence-${conf}`}
                                        className="text-sm font-normal"
                                    >
                                        {conf}%
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
