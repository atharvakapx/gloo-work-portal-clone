"use client";

import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

type BirthdayDatePickerProps = {
    selected: Date | undefined;
    onSelect: (date: Date | undefined) => void;
    placeholder?: string;
    startYear?: number;
    defaultYear?: number;
};

export function BirthdayDatePicker({
    selected,
    onSelect,
    placeholder = "Select birthday",
    startYear = 1940,
    defaultYear,
}: BirthdayDatePickerProps) {
    const currentYear = new Date().getFullYear();

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    data-empty={!selected}
                    className="data-[empty=true]:text-muted-foreground w-full justify-start text-left font-normal"
                >
                    <CalendarIcon />
                    {selected ? (
                        format(selected, "MMMM d, yyyy")
                    ) : (
                        <span>{placeholder}</span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    selected={selected}
                    onSelect={onSelect}
                    captionLayout="dropdown"
                    startMonth={new Date(startYear, 0)}
                    endMonth={new Date(currentYear, 11)}
                    defaultMonth={
                        selected ||
                        new Date(defaultYear ?? currentYear - 25, 0, 1)
                    }
                />
            </PopoverContent>
        </Popover>
    );
}
