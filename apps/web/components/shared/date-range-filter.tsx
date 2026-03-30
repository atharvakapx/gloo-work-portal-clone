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
import { useRef, useState } from "react";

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
    const isSelectingRef = useRef(false);

    const handleClear = () => {
        isSelectingRef.current = false;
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
                <Popover
                    open={isOpen}
                    onOpenChange={(open) => {
                        setIsOpen(open);
                        if (open) {
                            isSelectingRef.current = false;
                        }
                    }}
                >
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
                    <PopoverContent
                        className="w-auto p-0"
                        align="start"
                        onFocusOutside={(e) => e.preventDefault()}
                    >
                        <Calendar
                            mode="range"
                            selected={
                                value.from
                                    ? { from: value.from, to: value.to }
                                    : undefined
                            }
                            onSelect={(range) => {
                                if (!range) {
                                    isSelectingRef.current = false;
                                    onChange({
                                        from: undefined,
                                        to: undefined,
                                    });
                                    return;
                                }

                                if (!isSelectingRef.current) {
                                    // First click — start a new selection
                                    // Use range.to ?? range.from because v9 may
                                    // put the clicked date in either field
                                    const clicked = range.to ?? range.from;
                                    isSelectingRef.current = true;
                                    onChange({
                                        from: clicked,
                                        to: undefined,
                                    });
                                } else {
                                    // Second click — complete the range
                                    isSelectingRef.current = false;
                                    const clicked = range.to ?? range.from;
                                    let from = value.from!;
                                    let to = clicked!;
                                    // Ensure from <= to
                                    if (from > to) {
                                        [from, to] = [to, from];
                                    }
                                    onChange({ from, to });
                                    setIsOpen(false);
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
