"use client";

import { GlassDateField } from "@/components/ui/glass";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    formatDateOnly,
    getDateDifferenceInHours,
} from "@gloo-work-portal/utils/date";
import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { GlassFormSection } from "../ui/glass";
import { TimePicker } from "./time-picker";

export function TimeInputFields() {
    const {
        control,
        formState: { errors },
        setValue,
        watch,
    } = useFormContext();

    const date = watch("date");
    const startTime = watch("startTime");
    const endTime = watch("endTime");
    const allDay = watch("allDay");

    const [timeError, setTimeError] = useState<string | undefined>();

    // Calculate duration when date, startTime, or endTime changes
    useEffect(() => {
        if (date && startTime && endTime && !allDay) {
            try {
                // Combine date and time to create full datetime
                // formatDateOnly returns "YYYY-MM-DD" format, handle ISO strings by extracting date part
                const dateStr =
                    date instanceof Date
                        ? formatDateOnly(date)
                        : date.split("T")[0];

                // Parse date string (YYYY-MM-DD)
                const [year, month, day] = dateStr.split("-").map(Number);

                // Parse start time (HH:MM:SS format)
                const [startHour, startMin] = startTime.split(":").map(Number);

                // Parse end time (HH:MM:SS format)
                const [endHour, endMin] = endTime.split(":").map(Number);

                const startDate = new Date(
                    year,
                    month - 1,
                    day,
                    startHour,
                    startMin
                );
                const endDate = new Date(year, month - 1, day, endHour, endMin);

                // Validate: end time must be after start time
                if (endDate <= startDate) {
                    // If end time is before or equal to start time, show error
                    setTimeError("End time must be after start time");
                    setValue("durationInHours", 0, { shouldValidate: false });
                    return;
                }

                // Clear error if times are valid
                setTimeError(undefined);

                const duration = getDateDifferenceInHours(endDate, startDate);

                // Ensure duration is not negative (set to 0 if negative)
                if (duration < 0) {
                    setTimeError("End time must be after start time");
                    setValue("durationInHours", 0, { shouldValidate: false });
                    return;
                }

                // Round to nearest 15 minutes (0.25 hours)
                // This ensures duration aligns with 15-minute time slots
                const roundedDuration = Math.round(duration * 4) / 4;

                // Ensure minimum duration is 0.25 hours (15 minutes)
                const finalDuration = Math.max(0.25, roundedDuration);
                setValue("durationInHours", finalDuration);
            } catch (error) {
                // If calculation fails, don't update duration
                console.error("Error calculating duration:", error);
                setTimeError("Invalid time format");
            }
        } else if (allDay && date) {
            // For all-day events, set duration to 24 hours
            setTimeError(undefined);
            setValue("durationInHours", 24);
        } else {
            setTimeError(undefined);
        }
    }, [date, startTime, endTime, allDay, setValue]);

    return (
        <GlassFormSection
            title="Time Details"
            description="Set the date and time for this entry"
            icon={<Clock className="size-5" />}
        >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Date Field */}
                <GlassDateField
                    label="Date *"
                    name="date"
                    control={control}
                    required
                    error={errors.date?.message as string | undefined}
                    onDateSelect={(date) => {
                        if (date) {
                            // Convert Date to YYYY-MM-DD format
                            const dateString = formatDateOnly(date);
                            setValue("date", dateString);
                        } else {
                            setValue("date", "");
                        }
                    }}
                />

                {/* All Day Checkbox */}
                <div className="flex flex-col gap-2">
                    <Label className="text-card-foreground text-sm font-semibold">
                        All Day
                    </Label>
                    <div className="bg-card/20 border-border/30 flex items-center gap-3 rounded-lg border px-3 py-2">
                        <Controller
                            control={control}
                            name="allDay"
                            render={({ field }) => (
                                <Checkbox
                                    id="allDay"
                                    checked={field.value}
                                    onCheckedChange={(checked) => {
                                        field.onChange(Boolean(checked));
                                        if (checked) {
                                            setValue("startTime", "00:00:00");
                                            setValue("endTime", "23:59:59");
                                        }
                                    }}
                                />
                            )}
                        />
                        <Label
                            htmlFor="allDay"
                            className="cursor-pointer text-sm font-medium"
                        >
                            This is an all-day event
                        </Label>
                    </div>
                </div>

                {/* Start Time */}
                {!allDay && (
                    <TimePicker
                        name="startTime"
                        label="Start Time *"
                        required
                        error={errors.startTime?.message as string | undefined}
                        placeholder="Select start time"
                    />
                )}

                {/* End Time */}
                {!allDay && (
                    <TimePicker
                        name="endTime"
                        label="End Time *"
                        required
                        error={
                            timeError ||
                            (errors.endTime?.message as string | undefined)
                        }
                        placeholder="Select end time"
                    />
                )}

                {/* Duration Display */}
                {!allDay && watch("durationInHours") && (
                    <div className="flex flex-col gap-2">
                        <Label className="text-card-foreground text-sm font-semibold">
                            Duration
                        </Label>
                        <div className="bg-card/20 border-border/30 rounded-lg border px-3 py-2 text-sm">
                            <span className="text-foreground">
                                {watch("durationInHours")?.toFixed(2) || "0.00"}{" "}
                                hours
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </GlassFormSection>
    );
}
