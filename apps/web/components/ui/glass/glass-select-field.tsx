import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Controller } from "react-hook-form";

interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
}

interface GlassSelectFieldProps {
    name?: string;
    label: string;
    required?: boolean;
    error?: string;
    description?: string;
    placeholder?: string;
    value?: string;
    defaultValue?: string;
    options: SelectOption[];
    onValueChange?: (value: string) => void;
    disabled?: boolean;
    className?: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    control?: any;
}

const glassMorphSelectClasses = {
    trigger:
        "bg-card/30 border-border/40 w-full hover:bg-card/50 transition-colors",
    content: "bg-card/90 backdrop-blur-lg border-border/50 max-h-60",
    item: "hover:bg-primary/10",
};

export function GlassSelectField({
    name,
    label,
    required = false,
    error,
    description,
    placeholder = "Select an option",
    value,
    defaultValue,
    options,
    onValueChange,
    disabled = false,
    className,
    control,
}: GlassSelectFieldProps) {
    // If control is provided, use Controller for React Hook Form integration
    if (control && name) {
        return (
            <div className={cn("flex w-full flex-col gap-3", className)}>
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
                    name={name}
                    control={control}
                    render={({ field }) => (
                        <Select
                            value={field.value ?? undefined}
                            onValueChange={onValueChange ?? field.onChange}
                            disabled={disabled}
                        >
                            <SelectTrigger
                                className={glassMorphSelectClasses.trigger}
                            >
                                <SelectValue placeholder={placeholder} />
                            </SelectTrigger>
                            <SelectContent
                                className={glassMorphSelectClasses.content}
                            >
                                {options.map((option) => (
                                    <SelectItem
                                        key={option.value}
                                        value={option.value}
                                        disabled={option.disabled}
                                        className={glassMorphSelectClasses.item}
                                    >
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                />
                {error && <p className="text-sm text-red-500">{error}</p>}
            </div>
        );
    }

    // Fallback to basic Select when no control is provided
    return (
        <div className={cn("flex w-full flex-col gap-3", className)}>
            <Label className="text-card-foreground font-semibold">
                {label}
                {required && <span className="ml-1 text-red-500">*</span>}
            </Label>
            {description && (
                <p className="text-muted-foreground -mt-2 text-sm">
                    {description}
                </p>
            )}
            <Select
                value={value}
                defaultValue={defaultValue}
                onValueChange={onValueChange}
                disabled={disabled}
            >
                <SelectTrigger className={glassMorphSelectClasses.trigger}>
                    <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent className={glassMorphSelectClasses.content}>
                    {options.map((option) => (
                        <SelectItem
                            key={option.value}
                            value={option.value}
                            disabled={option.disabled}
                            className={glassMorphSelectClasses.item}
                        >
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
    );
}
