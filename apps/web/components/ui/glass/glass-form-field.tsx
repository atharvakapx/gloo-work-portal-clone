import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Textarea } from "@gloo-work-portal/ui/components/textarea";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import type { ReactNode } from "react";
import type { FieldValues, UseFormRegister } from "react-hook-form";

interface BaseFormFieldProps {
    name?: string;
    label: string;
    required?: boolean;
    error?: string;
    description?: string;
    className?: string;
    children?: ReactNode;
    disabled?: boolean;
}

interface GlassInputFieldProps extends BaseFormFieldProps {
    type?: "text" | "email" | "password" | "number" | "tel" | "url" | "time";
    placeholder?: string;
    value?: string | number;
    defaultValue?: string | number;
    prefix?: string;
    step?: string;
    min?: number;
    max?: number;
    // onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
    register?: UseFormRegister<FieldValues>; // react-hook-form register
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    registerOptions?: any; // react-hook-form register
}

interface GlassTextareaFieldProps extends BaseFormFieldProps {
    placeholder?: string;
    value?: string;
    defaultValue?: string;
    rows?: number;
    maxHeight?: string;
    // onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
    register?: UseFormRegister<FieldValues>; // react-hook-form register
}

const glassMorphInputClasses =
    "bg-card/30 border-border/40 hover:bg-card/50 focus:bg-card/60 transition-colors";

export function GlassInputField({
    name,
    label,
    required = false,
    error,
    description,
    className,
    type = "text",
    placeholder,
    value,
    defaultValue,
    prefix,
    step,
    min,
    max,
    register,
    disabled = false,
    registerOptions,
    ...props
}: GlassInputFieldProps) {
    return (
        <div className={cn("flex flex-col gap-3", className)}>
            <Label
                htmlFor={name}
                className="text-card-foreground font-semibold"
            >
                {label}
                {required && <span className="ml-1 text-red-500">*</span>}
            </Label>
            {description && (
                <p className="text-muted-foreground -mt-2 text-sm">
                    {description}
                </p>
            )}
            <div className="relative">
                {prefix && (
                    <span className="text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 transform text-sm">
                        {prefix}
                    </span>
                )}
                <Input
                    type={type}
                    placeholder={placeholder}
                    value={value}
                    defaultValue={defaultValue}
                    step={step}
                    min={min}
                    max={max}
                    id={name}
                    disabled={disabled}
                    className={cn(glassMorphInputClasses, prefix && "pl-8")}
                    {...(register && name
                        ? register(name, registerOptions)
                        : {})}
                    {...props}
                />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
    );
}

export function GlassTextareaField({
    name,
    label,
    required = false,
    error,
    description,
    className,
    placeholder,
    value,
    defaultValue,
    rows = 4,
    maxHeight = "max-h-40",
    register,
    disabled = false,
    ...props
}: GlassTextareaFieldProps) {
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
            <Textarea
                placeholder={placeholder}
                value={value}
                defaultValue={defaultValue}
                rows={rows}
                className={cn(glassMorphInputClasses, maxHeight)}
                disabled={disabled}
                {...(register && name ? register(name) : {})}
                {...props}
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
    );
}
