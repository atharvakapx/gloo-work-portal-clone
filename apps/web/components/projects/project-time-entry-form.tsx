"use client";

import {
    GlassInputField,
    GlassSelectField,
    GlassTextareaField,
} from "@/components/ui/glass";
import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_STATUS,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Pencil } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import { AddNotes } from "../time-manager/add-notes";
import { AdditionalLinks } from "../time-manager/additional-links";
import { SelectTask } from "../time-manager/select-task";
import { GlassFormSection } from "../ui/glass";

type ProjectTimeEntryFormProps = {
    projectId: string;
};

export function ProjectTimeEntryForm({ projectId }: ProjectTimeEntryFormProps) {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext();

    return (
        <>
            {/* Information Section */}
            <GlassFormSection
                title="Information"
                description="Add any extra information here"
                icon={<Pencil className="size-5" />}
            >
                {/* Hidden fields for category and projectId */}
                <input
                    type="hidden"
                    {...register("category")}
                    value={TIME_ENTRY_CATEGORIES.PROJECTS}
                />
                <input
                    type="hidden"
                    {...register("projectId")}
                    value={projectId}
                />

                <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                    {/* Title */}
                    <GlassInputField
                        name="title"
                        label="Title"
                        required
                        placeholder="Enter title"
                        register={register}
                        error={errors.title?.message as string | undefined}
                    />

                    {/* Type */}
                    <GlassSelectField
                        name="type"
                        label="Type"
                        required
                        placeholder="Select a type"
                        options={Object.values(TIME_ENTRY_TYPES).map((val) => ({
                            value: val,
                            label: Capitalize(val),
                        }))}
                        control={control}
                        error={errors.type?.message as string | undefined}
                    />

                    {/* Status */}
                    <GlassSelectField
                        name="status"
                        label="Status"
                        required
                        placeholder="Select status"
                        options={Object.values(TIME_ENTRY_STATUS).map(
                            (val) => ({
                                value: val,
                                label: Capitalize(val),
                            })
                        )}
                        control={control}
                        error={errors.status?.message as string | undefined}
                    />

                    {/* Task Selection */}
                    <SelectTask />

                    {/* Priority */}
                    <div className="flex flex-col gap-2">
                        <Label className="text-card-foreground text-sm font-semibold">
                            Priority
                        </Label>
                        <div className="bg-card/20 border-border/30 flex items-center gap-3 rounded-lg border px-3 py-2">
                            <Controller
                                control={control}
                                name="isHighPriority"
                                render={({ field }) => (
                                    <Checkbox
                                        id="isHighPriority"
                                        checked={field.value}
                                        onCheckedChange={(checked) =>
                                            field.onChange(Boolean(checked))
                                        }
                                    />
                                )}
                            />
                            <Label
                                htmlFor="isHighPriority"
                                className="cursor-pointer text-sm font-medium"
                            >
                                High Priority
                            </Label>
                        </div>
                    </div>
                </div>
            </GlassFormSection>

            {/* Description */}
            <GlassFormSection
                title="Description"
                description="Add any extra information here"
                icon={<Pencil className="size-5" />}
            >
                <GlassTextareaField
                    name="description"
                    label="Description"
                    placeholder="Add description"
                    register={register}
                    error={errors.description?.message as string | undefined}
                />
            </GlassFormSection>

            {/* Notes and Additional Links */}
            <AddNotes />
            <AdditionalLinks />
        </>
    );
}
