"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { Calendar } from "@gloo-work-portal/ui/components/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { useState } from "react";

type DateRange = {
    from: Date | undefined;
    to: Date | undefined;
};

type DateRangeFilterProps = {
    value: DateRange;
    onChange: (range: DateRange) => void;
    placeholder?: string;
    label?: string;
};

export function DateRangeFilter({
    value,
    onChange,
    placeholder = "Filter by date range",
    label,
}: DateRangeFilterProps) {
    const [isOpen, setIsOpen] = useState(false);

    const handleClear = () => {
        onChange({ from: undefined, to: undefined });
    };

    const hasValue = value.from || value.to;

    return (
        <div className="flex shrink-0 flex-col gap-1">
            {label && (
                <span className="text-muted-foreground text-xs font-medium">
                    {label}
                </span>
            )}
            <div className="flex items-center gap-2">
                <Popover open={isOpen} onOpenChange={setIsOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            data-empty={!hasValue}
                            className="w-full max-w-[280px] justify-start text-left font-normal"
                        >
                            <CalendarIcon className="mr-2 size-4" />
                            {value.from ? (
                                value.to ? (
                                    <>
                                        {format(value.from, "MMM dd, yyyy")} -{" "}
                                        {format(value.to, "MMM dd, yyyy")}
                                    </>
                                ) : (
                                    format(value.from, "MMM dd, yyyy")
                                )
                            ) : (
                                <span>{placeholder}</span>
                            )}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            mode="range"
                            selected={
                                value.from
                                    ? { from: value.from, to: value.to }
                                    : undefined
                            }
                            onSelect={(range) => {
                                if (range) {
                                    onChange({
                                        from: range.from,
                                        to: range.to,
                                    });
                                    if (range.from && range.to) {
                                        setIsOpen(false);
                                    }
                                } else {
                                    onChange({
                                        from: undefined,
                                        to: undefined,
                                    });
                                }
                            }}
                            numberOfMonths={2}
                        />
                    </PopoverContent>
                </Popover>

                {hasValue && (
                    <Button
                        className="-translate-x-11"
                        variant="ghost"
                        size="icon"
                        onClick={handleClear}
                    >
                        <X className="size-4" />
                    </Button>
                )}
            </div>
        </div>
    );
}
