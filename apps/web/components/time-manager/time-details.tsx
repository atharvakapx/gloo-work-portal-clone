import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    formatToLocalDateString,
    getDateDifferenceInHours,
} from "@gloo-work-portal/utils/date";
import { Pencil } from "lucide-react";
import { useEffect } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { GlassFormSection } from "../ui/glass";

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
        formState: { errors },
    } = useFormContext();

    const durationInHours = watch("durationInHours");
    const allDay = watch("allDay");
    const date = watch("date");
    const startTime = watch("startTime");
    const endTime = watch("endTime");

    // Keep durationInHours in sync with start/end time changes.
    // Without this, the displayed duration and the value persisted on submit
    // remain pinned to the original value when the dialog opened.
    // allDay entries are skipped: their start/end aren't editable here, so
    // the originally-stored duration should pass through untouched.
    useEffect(() => {
        if (allDay) return;
        if (!date || !startTime || !endTime) return;

        const dateOnly =
            typeof date === "string" ? date.split("T")[0] : String(date);
        const [year, month, day] = dateOnly.split("-").map(Number);
        const [startHour, startMin] = startTime.split(":").map(Number);
        const [endHour, endMin] = endTime.split(":").map(Number);

        if (
            [year, month, day, startHour, startMin, endHour, endMin].some((n) =>
                Number.isNaN(n)
            )
        ) {
            return;
        }

        const startDate = new Date(year, month - 1, day, startHour, startMin);
        const endDate = new Date(year, month - 1, day, endHour, endMin);

        if (endDate <= startDate) {
            // Don't push an invalid value into the schema (min is 0.01); leave
            // the previous value so the schema-level error surfaces on submit.
            return;
        }

        const duration = getDateDifferenceInHours(endDate, startDate);
        setValue("durationInHours", duration, { shouldValidate: false });
    }, [date, startTime, endTime, allDay, setValue]);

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
                                            formatToLocalDateString(date)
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
                                                val ? `${val}:00` : null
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
                                                val ? `${val}:00` : null
                                            );
                                        }}
                                    />
                                )}
                            />
                            {errors.endTime && (
                                <p className="text-sm text-red-500">
                                    {errors.endTime.message as string}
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
