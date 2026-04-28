"use client";

import { GlassDateField } from "@/components/ui/glass";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { formatDateOnly } from "@gloo-work-portal/utils/date";
import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { GlassFormSection } from "../ui/glass";
import { computeDurationHours } from "./duration";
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

    useEffect(() => {
        if (date && startTime && endTime && !allDay) {
            const result = computeDurationHours(date, startTime, endTime);

            if (!result.ok) {
                setTimeError(result.reason);
                setValue("durationInHours", 0, { shouldValidate: false });
                return;
            }

            setTimeError(undefined);

            // 0.25h grid matches the 15-minute time slots used elsewhere.
            const roundedDuration = Math.round(result.durationHours * 4) / 4;
            setValue("durationInHours", Math.max(0.25, roundedDuration));
        } else if (allDay && date) {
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
