"use client";

import { useSession } from "@/lib/auth";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import { FileUploader } from "@gloo-work-portal/ui/components/file-uploader";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Textarea } from "@gloo-work-portal/ui/components/textarea";
import { cn } from "@gloo-work-portal/ui/lib/utils";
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

export function SubmitExpenseForm() {
    const {
        control,
        register,
        formState: { errors },
    } = useFormContext();

    const { data: session } = useSession();
    const expenseType = useWatch({ control, name: "type" });

    return (
        <>
            {/* submitted by */}
            <div className="border-border flex flex-col gap-2 rounded-md border p-3">
                <Label htmlFor="submittedBy">Submitted by:</Label>
                <span className="font-medium">
                    {session?.user?.name || session?.user?.email}
                </span>
                {errors.submittedBy && (
                    <p className="text-sm text-red-500">
                        {errors.submittedBy?.message as string}
                    </p>
                )}
            </div>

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
                                                    : "border-border hover:bg-primary-foreground"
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
                    <Label htmlFor="projectId">Project</Label>
                    <Controller
                        control={control}
                        name="projectId"
                        render={({ field }) => (
                            <Combobox
                                options={projects}
                                value={field.value as string}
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

            {/* payment date */}
            <div className="flex w-full flex-col gap-2">
                <Label htmlFor="paymentDate">Payment Date *</Label>
                <Controller
                    control={control}
                    name="paymentDate"
                    render={({ field }) => (
                        <DatePicker
                            selected={field.value}
                            onSelect={field.onChange}
                        />
                    )}
                />
                {errors.paymentDate && (
                    <p className="text-sm text-red-500">
                        {errors.paymentDate?.message as string}
                    </p>
                )}
            </div>

            {/* file uploader (fileId) */}
            <div className="flex flex-col gap-2">
                <Label>Upload Receipt or Invoice *</Label>
                <FileUploader />
                {errors.fileId && (
                    <p className="text-sm text-red-500">
                        {errors.fileId?.message as string}
                    </p>
                )}
            </div>

            {/* gst */}
            <div className="border-border flex items-center gap-3 rounded-md border p-3">
                <Controller
                    control={control}
                    name="includeGST"
                    render={({ field }) => (
                        <Checkbox
                            id="includeGST"
                            checked={field.value}
                            onCheckedChange={(checked) =>
                                field.onChange(Boolean(checked))
                            }
                        />
                    )}
                />
                <Label htmlFor="includeGST" className="w-full cursor-pointer">
                    Payments include GST
                </Label>
            </div>
        </>
    );
}
