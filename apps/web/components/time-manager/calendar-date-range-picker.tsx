"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { Calendar } from "@gloo-work-portal/ui/components/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useEffect, useState } from "react";

type CalendarDateRangePickerProps = {
    onDateChange: (date: Date) => void;
    currentDate?: Date;
};

export function CalendarDateRangePicker({
    onDateChange,
    currentDate,
}: CalendarDateRangePickerProps) {
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(
        currentDate || new Date()
    );
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (currentDate) {
            setSelectedDate(currentDate);
        }
    }, [currentDate]);

    // Calculate current week range (Sunday to Saturday)
    const getCurrentWeekRange = (date: Date) => {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day; // Adjust to Sunday
        const sunday = new Date(d);
        sunday.setDate(diff);
        sunday.setHours(0, 0, 0, 0);
        const saturday = new Date(sunday);
        saturday.setDate(sunday.getDate() + 6);
        saturday.setHours(23, 59, 59, 999);
        return { from: sunday, to: saturday };
    };

    const weekRange = selectedDate
        ? getCurrentWeekRange(new Date(selectedDate))
        : getCurrentWeekRange(new Date());

    const handleDateSelect = (date: Date | undefined) => {
        if (date) {
            setSelectedDate(date);
            onDateChange(date);
            setIsOpen(false);
        }
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className="w-full max-w-[280px] justify-start text-left font-normal"
                >
                    <CalendarIcon className="mr-2 size-4" />
                    {weekRange.from && weekRange.to ? (
                        <>
                            {format(weekRange.from, "MMM dd")} -{" "}
                            {format(weekRange.to, "MMM dd, yyyy")}
                        </>
                    ) : (
                        <span>Pick a date</span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={handleDateSelect}
                    initialFocus
                />
            </PopoverContent>
        </Popover>
    );
}
