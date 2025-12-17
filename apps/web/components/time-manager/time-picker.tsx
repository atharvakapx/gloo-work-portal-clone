"use client";

import { GlassSelectField } from "@/components/ui/glass";
import { useFormContext } from "react-hook-form";

type TimePickerProps = {
    name: string;
    label: string;
    required?: boolean;
    error?: string;
    description?: string;
    placeholder?: string;
    disabled?: boolean;
};

// Generate time options in 15-minute intervals
function generateTimeOptions(): { value: string; label: string }[] {
    const options: { value: string; label: string }[] = [];

    for (let hour = 0; hour < 24; hour++) {
        for (let minute = 0; minute < 60; minute += 15) {
            const hourStr = hour.toString().padStart(2, "0");
            const minuteStr = minute.toString().padStart(2, "0");
            const timeValue = `${hourStr}:${minuteStr}:00`; // HH:MM:SS format for API

            // Format for 12-hour display with AM/PM
            const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
            const ampm = hour < 12 ? "AM" : "PM";
            const displayLabel = `${displayHour}:${minuteStr} ${ampm}`;

            options.push({
                value: timeValue,
                label: displayLabel,
            });
        }
    }

    return options;
}

const TIME_OPTIONS = generateTimeOptions();

export function TimePicker({
    name,
    label,
    required = false,
    error,
    description,
    placeholder = "Select time",
    disabled = false,
}: TimePickerProps) {
    const { control } = useFormContext();

    return (
        <GlassSelectField
            name={name}
            label={label}
            required={required}
            error={error}
            description={description}
            placeholder={placeholder}
            options={TIME_OPTIONS}
            control={control}
            disabled={disabled}
        />
    );
}
