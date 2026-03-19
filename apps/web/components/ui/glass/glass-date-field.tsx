import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { Label } from "@gloo-work-portal/ui/components/label";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import type { Control } from "react-hook-form";
import { Controller } from "react-hook-form";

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
}: GlassDateFieldProps) {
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
                                ? new Date(field.value)
                                : defaultValue
                                  ? new Date(defaultValue)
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
                        disabled={
                            disablePastDates
                                ? { before: new Date() }
                                : undefined
                        }
                    />
                )}
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
    );
}
