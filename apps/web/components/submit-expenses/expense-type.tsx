import { EXPENSE_TYPES } from "@gloo-work-portal/constants/db";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Textarea } from "@gloo-work-portal/ui/components/textarea";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { useEffect } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";

const projects = [
    {
        value: "next.js",
        label: "Next.js",
    },
    {
        value: "sveltekit",
        label: "SvelteKit",
    },
    {
        value: "nuxt.js",
        label: "Nuxt.js",
    },
    {
        value: "remix",
        label: "Remix",
    },
    {
        value: "astro",
        label: "Astro",
    },
];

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
            {/* expense type */}
            <div className="flex flex-col gap-2">
                <Label>Expense Type *</Label>
                <Controller
                    control={control}
                    name="type"
                    render={({ field }) => {
                        return (
                            <div className="flex w-full gap-4">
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
                                                "flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border p-3 transition-colors",
                                                isSelected
                                                    ? "bg-primary text-white"
                                                    : "border-border hover:bg-accent"
                                            )}
                                        >
                                            <span className="text-sm font-medium">
                                                {type.title}
                                            </span>
                                            <span className="text-center text-xs">
                                                {type.subtitle}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    }}
                />
            </div>

            {/* description (only for "misc") */}
            {expenseType === "misc" && (
                <div className="flex flex-col gap-2">
                    <Label htmlFor="description">Description *</Label>
                    <Textarea
                        id="description"
                        placeholder="Explain the expense..."
                        {...register("description")}
                    />

                    {errors.description && (
                        <p className="text-sm text-red-500">
                            {errors.description?.message as string}
                        </p>
                    )}
                </div>
            )}

            {/* project (only for "project") */}
            {expenseType === "project" && (
                <div className="flex flex-col gap-2">
                    <Label htmlFor="projectId">Project *</Label>
                    <Controller
                        control={control}
                        name="projectId"
                        render={({ field }) => (
                            <Combobox
                                options={projects}
                                value={field.value}
                                onChange={field.onChange}
                            />
                        )}
                    />
                    {errors.projectId && (
                        <p className="text-sm text-red-500">
                            {errors.projectId?.message as string}
                        </p>
                    )}
                </div>
            )}
        </>
    );
}
