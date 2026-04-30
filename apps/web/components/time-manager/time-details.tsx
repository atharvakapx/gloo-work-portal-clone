import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { formatToLocalDateString } from "@gloo-work-portal/utils/date";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { GlassFormSection } from "../ui/glass";
import { computeDurationHours } from "./duration";

/**
 * Parse a date string into a local-midnight Date to avoid
 * the off-by-one bug caused by `new Date("YYYY-MM-DD")` treating
 * the string as UTC midnight.
 * Handles both "YYYY-MM-DD" and full ISO strings like "YYYY-MM-DDT00:00:00.000Z".
 */
function parseDateString(value: string | Date): Date {
    if (value instanceof Date) return value;
    const dateOnly = value.split("T")[0];
    const [year, month, day] = dateOnly.split("-").map(Number);
    return new Date(year, month - 1, day);
}

/**
 * Trim seconds from HH:MM:SS to HH:MM for input display
 */
function trimSeconds(time: string | null | undefined): string {
    if (!time) return "";
    return time.length > 5 ? time.substring(0, 5) : time;
}

export function TimeDetails() {
    const {
        watch,
        setValue,
        control,
        formState: { errors, dirtyFields },
    } = useFormContext();

    const durationInHours = watch("durationInHours");
    const allDay = watch("allDay");
    const date = watch("date");
    const startTime = watch("startTime");
    const endTime = watch("endTime");

    const [timeError, setTimeError] = useState<string | undefined>();

    // Only sync durationInHours after the user has actually edited a time
    // field — react-hook-form's dirtyFields tracks against the last `reset()`,
    // so opening the dialog with stored values is not "dirty" and the form's
    // "no changes detected" guard stays honest.
    useEffect(() => {
        if (allDay || !date || !startTime || !endTime) {
            setTimeError(undefined);
            return;
        }

        const userEditedTime =
            dirtyFields.date || dirtyFields.startTime || dirtyFields.endTime;
        if (!userEditedTime) return;

        const result = computeDurationHours(date, startTime, endTime);

        if (!result.ok) {
            setTimeError(result.reason);
            setValue("durationInHours", 0, { shouldValidate: false });
            return;
        }

        setTimeError(undefined);
        setValue("durationInHours", result.durationHours, {
            shouldValidate: false,
        });
    }, [
        date,
        startTime,
        endTime,
        allDay,
        dirtyFields.date,
        dirtyFields.startTime,
        dirtyFields.endTime,
        setValue,
    ]);

    const endTimeError =
        timeError ?? (errors.endTime?.message as string | undefined);

    return (
        <GlassFormSection
            title="Time Details"
            description="Adjust date and time for this entry"
            icon={<Pencil className="size-5" />}
        >
            <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
                {/* Date */}
                <div className="flex flex-col gap-2">
                    <Label className="text-foreground font-medium">Date</Label>
                    <Controller
                        control={control}
                        name="date"
                        render={({ field }) => (
                            <DatePicker
                                selected={
                                    field.value
                                        ? parseDateString(field.value)
                                        : undefined
                                }
                                onSelect={(date) => {
                                    if (date) {
                                        setValue(
                                            "date",
                                            formatToLocalDateString(date),
                                            { shouldDirty: true }
                                        );
                                    }
                                }}
                            />
                        )}
                    />
                    {errors.date && (
                        <p className="text-sm text-red-500">
                            {errors.date.message as string}
                        </p>
                    )}
                </div>

                {!allDay && (
                    <>
                        {/* Start Time */}
                        <div className="flex flex-col gap-2">
                            <Label className="text-foreground font-medium">
                                Start Time
                            </Label>
                            <Controller
                                control={control}
                                name="startTime"
                                render={({ field }) => (
                                    <Input
                                        type="time"
                                        value={trimSeconds(field.value)}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setValue(
                                                "startTime",
                                                val ? `${val}:00` : null,
                                                { shouldDirty: true }
                                            );
                                        }}
                                    />
                                )}
                            />
                            {errors.startTime && (
                                <p className="text-sm text-red-500">
                                    {errors.startTime.message as string}
                                </p>
                            )}
                        </div>

                        {/* End Time */}
                        <div className="flex flex-col gap-2">
                            <Label className="text-foreground font-medium">
                                End Time
                            </Label>
                            <Controller
                                control={control}
                                name="endTime"
                                render={({ field }) => (
                                    <Input
                                        type="time"
                                        value={trimSeconds(field.value)}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setValue(
                                                "endTime",
                                                val ? `${val}:00` : null,
                                                { shouldDirty: true }
                                            );
                                        }}
                                    />
                                )}
                            />
                            {endTimeError && (
                                <p className="text-sm text-red-500">
                                    {endTimeError}
                                </p>
                            )}
                        </div>
                    </>
                )}

                {durationInHours != null && (
                    <div className="flex flex-col gap-2">
                        <Label className="text-foreground font-medium">
                            Duration
                        </Label>
                        <span className="text-muted-foreground">
                            {durationInHours} hour
                        </span>
                    </div>
                )}

                <div className="flex flex-col gap-2">
                    <Label className="text-foreground font-medium">
                        All Day
                    </Label>
                    <span className="text-muted-foreground">
                        {allDay ? "Yes" : "No"}
                    </span>
                </div>
            </div>
        </GlassFormSection>
    );
}
