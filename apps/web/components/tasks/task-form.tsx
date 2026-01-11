import { AdditionalLinks } from "@/components/leads/additional-links";
import { SelectUsers } from "@/components/shared/select-users";
import type { Task } from "@gloo-work-portal/api-types";
import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { Controller, useFormContext } from "react-hook-form";
import { TextEditor } from "../text-editor/text-editor";
import {
    GlassDateField,
    GlassFormSection,
    GlassInputField,
    GlassSelectField,
} from "../ui/glass";

export function TaskForm({
    defaultData,
}: {
    defaultData?: Task;
    projectId: string;
}) {
    const {
        register,
        formState: { errors },
        control,
        setValue,
        watch,
    } = useFormContext();

    const description = watch("description", defaultData?.description ?? "");

    return (
        <div className="flex flex-col gap-6">
            {/* Basic Information */}
            <GlassFormSection
                title="Basic Information"
                description="Set the basic information for this task"
            >
                <div className="grid grid-cols-2 gap-6">
                    {/* Title */}
                    <GlassInputField
                        label="Title"
                        placeholder="Enter title"
                        defaultValue={defaultData?.title}
                        register={register}
                        error={errors.title?.message as string}
                        name="title"
                    />

                    {/* Status */}
                    <GlassSelectField
                        name="status"
                        label="Status"
                        required
                        placeholder="Select a status"
                        control={control}
                        error={errors.status?.message as string}
                        options={Object.values(TASK_STATUS).map((type) => ({
                            value: type,
                            label: Capitalize(type),
                        }))}
                    />

                    {/* Is Urgent */}
                    <div className="flex flex-col gap-2">
                        <Label className="text-card-foreground text-sm font-semibold">
                            Urgency
                        </Label>
                        <div className="bg-card/20 border-border/30 flex items-center gap-3 rounded-lg border p-3">
                            <Controller
                                control={control}
                                name="isUrgent"
                                render={({ field }) => (
                                    <Checkbox
                                        id="isUrgent"
                                        checked={field.value}
                                        onCheckedChange={(checked) =>
                                            field.onChange(Boolean(checked))
                                        }
                                    />
                                )}
                            />
                            <Label
                                htmlFor="isUrgent"
                                className="text-sm font-medium"
                            >
                                Mark as Urgent
                            </Label>
                        </div>
                    </div>
                </div>
            </GlassFormSection>

            {/* start and due date */}
            <GlassFormSection
                title="Start and Due Date"
                description="Set the start and due date for this task"
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassDateField
                        name="startDate"
                        label="Start Date"
                        required
                        control={control}
                        error={errors.startDate?.message as string}
                        onDateSelect={(date: Date | undefined) => {
                            const iso = date
                                ? toUTCDateOnlyISOString(date)
                                : "";
                            setValue("startDate", iso);
                        }}
                        defaultValue={
                            defaultData?.startDate
                                ? new Date(defaultData.startDate)
                                : undefined
                        }
                    />

                    <GlassDateField
                        name="dueDate"
                        label="Due Date"
                        required
                        control={control}
                        error={errors.dueDate?.message as string}
                        onDateSelect={(date: Date | undefined) => {
                            const iso = date
                                ? toUTCDateOnlyISOString(date)
                                : "";
                            setValue("dueDate", iso);
                        }}
                        defaultValue={
                            defaultData?.dueDate
                                ? new Date(defaultData.dueDate)
                                : undefined
                        }
                    />
                </div>
            </GlassFormSection>

            {/* Scheduling - Time Manager Integration */}
            <GlassFormSection
                title="Scheduling"
                description="Set time slots for this task (optional - for time manager integration)"
            >
                <div className="grid grid-cols-3 gap-6">
                    <GlassInputField
                        name="startTime"
                        label="Start Time"
                        type="time"
                        register={register}
                        defaultValue={defaultData?.startTime ?? undefined}
                        error={errors.startTime?.message as string}
                    />

                    <GlassInputField
                        name="endTime"
                        label="End Time"
                        type="time"
                        register={register}
                        defaultValue={defaultData?.endTime ?? undefined}
                        error={errors.endTime?.message as string}
                    />

                    <GlassInputField
                        name="estimatedHours"
                        label="Estimated Hours"
                        type="number"
                        step="0.5"
                        min={0}
                        placeholder="e.g. 2.5"
                        register={register}
                        registerOptions={{ valueAsNumber: true }}
                        defaultValue={
                            defaultData?.estimatedHours
                                ? Number(defaultData.estimatedHours)
                                : undefined
                        }
                        error={errors.estimatedHours?.message as string}
                    />
                </div>
            </GlassFormSection>

            {/* description */}
            <GlassFormSection>
                <Label className="mb-2" htmlFor="description">
                    Description
                </Label>

                <TextEditor
                    value={description}
                    onChange={(value) => setValue("description", value)}
                />
            </GlassFormSection>

            {/* Assignees */}
            <GlassFormSection
                title="Assignees"
                description="Assign users to this task"
            >
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="assignees">Assignees</Label>

                    <SelectUsers
                        onValueChange={(value) => setValue("assignees", value)}
                        defaultValue={
                            defaultData?.assignees?.map((a) => a.id) ?? []
                        }
                    />

                    {errors.assignees && (
                        <p className="text-sm text-red-500">
                            {errors.assignees.message as string}
                        </p>
                    )}
                </div>
            </GlassFormSection>

            {/* Additional Links */}
            <AdditionalLinks />
        </div>
    );
}
