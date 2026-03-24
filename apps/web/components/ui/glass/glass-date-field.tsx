import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Label } from "@gloo-work-portal/ui/components/label";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import type { ComponentProps } from "react";
import type { Control } from "react-hook-form";
import { Controller } from "react-hook-form";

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

interface GlassDateFieldProps {
    label: string;
    name: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    control: Control<any>;
    required?: boolean;
    error?: string;
    description?: string;
    placeholder?: string;
    className?: string;
    onDateSelect?: (date: Date | undefined) => void;
    defaultValue?: Date | string;
    disablePastDates?: boolean;
    disabledDates?: (date: Date) => boolean;
}

export function GlassDateField({
    label,
    name,
    control,
    required = false,
    error,
    description,
    className,
    onDateSelect,
    defaultValue,
    disablePastDates = false,
    disabledDates,
}: GlassDateFieldProps) {
    const calendarDisabled: ComponentProps<typeof DatePicker>["disabled"] =
        (() => {
            if (!disablePastDates && !disabledDates) return undefined;
            if (disablePastDates && !disabledDates)
                return { before: new Date() };
            if (!disablePastDates && disabledDates) return disabledDates;
            return [disabledDates!, { before: new Date() }];
        })();
    return (
        <div className={cn("flex flex-col gap-3", className)}>
            <Label className="text-card-foreground font-semibold">
                {label}
                {required && <span className="ml-1 text-red-500">*</span>}
            </Label>
            {description && (
                <p className="text-muted-foreground -mt-2 text-sm">
                    {description}
                </p>
            )}
            <Controller
                control={control}
                name={name}
                render={({ field }) => (
                    <DatePicker
                        selected={
                            field.value
                                ? parseDateString(field.value)
                                : defaultValue
                                  ? parseDateString(defaultValue)
                                  : undefined
                        }
                        onSelect={(date) => {
                            // If onDateSelect is provided, let it handle the conversion
                            if (onDateSelect) {
                                onDateSelect(date);
                            } else {
                                // Default behavior: store the date directly
                                field.onChange(date);
                            }
                        }}
                        disabled={calendarDisabled}
                    />
                )}
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
    );
}
