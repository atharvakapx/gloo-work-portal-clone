import { GlassFormSection, GlassTextareaField } from "@/components/ui/glass";
import { EXPENSE_TYPES } from "@gloo-work-portal/constants/db";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { FileText, FolderOpen, Tag } from "lucide-react";
import { useEffect } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { SelectProject } from "../shared/select-project";

const expenseTypes = [
    { title: "Staff Claims", subtitle: "Personal expenses", value: "staff" },
    {
        title: "Project Costs",
        subtitle: "Project-related expenses",
        value: "project",
    },
    { title: "Others", subtitle: "Miscellaneous expenses", value: "misc" },
];

export function ExpenseType() {
    const {
        control,
        register,
        formState: { errors },
        setValue,
    } = useFormContext();

    const expenseType = useWatch({ control, name: "type" });

    useEffect(() => {
        if (expenseType === EXPENSE_TYPES.MISC) {
            setValue("projectId", null);
        } else if (expenseType === EXPENSE_TYPES.PROJECT) {
            setValue("projectId", null);
            setValue("description", null);
        } else if (expenseType === EXPENSE_TYPES.STAFF) {
            setValue("projectId", null);
            setValue("description", null);
        }
    }, [expenseType]); // eslint-disable-line

    return (
        <>
            <GlassFormSection
                title="Expense Type"
                description="Select the category that best describes your expenses"
                icon={<Tag className="size-5" />}
            >
                <Controller
                    control={control}
                    name="type"
                    render={({ field }) => {
                        return (
                            <div className="grid grid-cols-3 gap-4">
                                {expenseTypes.map((type) => {
                                    const isSelected =
                                        field.value === type.value;
                                    return (
                                        <div
                                            key={type.value}
                                            role="button"
                                            onClick={() =>
                                                field.onChange(type.value)
                                            }
                                            className={cn(
                                                "flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border p-4 transition-all duration-200 hover:scale-[1.02] hover:shadow-md",
                                                isSelected
                                                    ? "bg-primary/90 border-primary text-white shadow-lg backdrop-blur-sm"
                                                    : "bg-card/30 border-border/40 hover:bg-card/50 hover:border-border/60 backdrop-blur-sm"
                                            )}
                                        >
                                            <span className="mb-1 text-sm font-semibold">
                                                {type.title}
                                            </span>
                                            <span
                                                className={cn(
                                                    "text-center text-xs",
                                                    isSelected
                                                        ? "text-white/80"
                                                        : "text-muted-foreground"
                                                )}
                                            >
                                                {type.subtitle}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    }}
                />

                {errors.type && (
                    <p className="mt-2 text-sm text-red-500">
                        {errors.type?.message as string}
                    </p>
                )}
            </GlassFormSection>

            {/* description (only for "misc") */}
            {expenseType === "misc" && (
                <GlassFormSection
                    title="Description"
                    icon={<FileText className="size-5" />}
                >
                    <GlassTextareaField
                        name="description"
                        label="Description"
                        required
                        placeholder="Explain the expense in detail..."
                        register={register}
                        error={errors.description?.message as string}
                    />
                </GlassFormSection>
            )}

            {/* project (only for "project") */}
            {expenseType === "project" && (
                <GlassFormSection
                    title="Select Project"
                    description="Choose the project this expense is associated with"
                    icon={<FolderOpen className="size-5" />}
                >
                    <SelectProject />
                </GlassFormSection>
            )}
        </>
    );
}
