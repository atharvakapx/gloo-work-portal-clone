"use client";

import { AdditionalLinks } from "@/components/leads/additional-links";
import { SelectUsers } from "@/components/shared/select-users";
import { useCreateTemplateSubtask } from "@/hooks/task-templates/useCreateTemplateSubtask";
import { useUpdateTemplateSubtask } from "@/hooks/task-templates/useUpdateTemplateSubtask";
import { uploadFile } from "@/hooks/uploads/useUploadFile";
import type { TemplateSubtask } from "@gloo-work-portal/api-types";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { Label } from "@gloo-work-portal/ui/components/label";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { formatToLocalDateString } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createTemplateSubtaskSchema,
    type CreateTemplateSubtaskSchema,
} from "@gloo-work-portal/validators/template-subtask";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckSquare, Clock, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
    Controller,
    FormProvider,
    useForm,
    useFormContext,
} from "react-hook-form";
import { RichTextEditor } from "@/components/rich-description";
import {
    GlassDateField,
    GlassDialogContent,
    GlassFormSection,
    GlassInputField,
    GlassSelectField,
} from "../ui/glass";

function generateTimeSlots(): { value: string; label: string }[] {
    const slots: { value: string; label: string }[] = [];
    const startHour = 10;
    for (let i = 0; i < 24 * 4; i++) {
        const adjustedSlot = (startHour * 4 + i) % (24 * 4);
        const hour = Math.floor(adjustedSlot / 4);
        const minute = (adjustedSlot % 4) * 15;
        const hourStr = hour.toString().padStart(2, "0");
        const minuteStr = minute.toString().padStart(2, "0");
        const value = `${hourStr}:${minuteStr}`;
        const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        const ampm = hour < 12 ? "AM" : "PM";
        const label = `${hour12}:${minuteStr} ${ampm}`;
        slots.push({ value, label });
    }
    return slots;
}

function calculateEstimatedHours(
    startTime: string | null | undefined,
    endTime: string | null | undefined
): number | null {
    if (!startTime || !endTime) return null;
    const [startH, startM] = startTime.split(":").map(Number);
    const [endH, endM] = endTime.split(":").map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    if (endMinutes <= startMinutes) return null;
    return (endMinutes - startMinutes) / 60;
}

function formatHours(hours: number | null): string {
    if (hours === null) return "-";
    if (hours < 1) {
        const minutes = Math.round(hours * 60);
        return `${minutes} min`;
    }
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 0) return `${h}h`;
    return `${h}h ${m}min`;
}

function generateDurationOptions(): { value: string; label: string }[] {
    const options: { value: string; label: string }[] = [];
    for (let minutes = 15; minutes <= 480; minutes += 15) {
        const hours = minutes / 60;
        const value = hours.toString();
        let label: string;
        if (minutes < 60) {
            label = `${minutes} min`;
        } else {
            const h = Math.floor(hours);
            const m = minutes % 60;
            label = m > 0 ? `${h}h ${m}min` : `${h}h`;
        }
        options.push({ value, label });
    }
    return options;
}

const CLEAR_TIME_VALUE = "__clear__";
const TIME_SLOTS = [
    { value: CLEAR_TIME_VALUE, label: "No Time" },
    ...generateTimeSlots(),
];
const DURATION_OPTIONS = generateDurationOptions();

type SubtemplateFormProps = {
    open: boolean;
    templateId: string;
    existingSubtask?: TemplateSubtask;
    onClose: () => void;
    onSaved: () => void;
};

export function SubtemplateForm({
    open,
    templateId,
    existingSubtask,
    onClose,
    onSaved,
}: SubtemplateFormProps) {
    const isEditing = !!existingSubtask;
    const { mutateAsync: createSubtask } = useCreateTemplateSubtask();
    const { mutateAsync: updateSubtask } = useUpdateTemplateSubtask();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm({
        resolver: zodResolver(createTemplateSubtaskSchema),
        defaultValues: {
            title: existingSubtask?.title ?? "",
            description: existingSubtask?.description ?? "",
            isUrgent: existingSubtask?.isUrgent ?? false,
            isBillable: existingSubtask?.isBillable ?? true,
            startDate: existingSubtask?.startDate ?? undefined,
            dueDate: existingSubtask?.dueDate ?? undefined,
            startTime: existingSubtask?.startTime?.substring(0, 5) ?? undefined,
            endTime: existingSubtask?.endTime?.substring(0, 5) ?? undefined,
            estimatedHours: existingSubtask?.estimatedHours ?? undefined,
            assignees: existingSubtask?.assignees?.map((a) => a.id) ?? [],
            additionalLinks: existingSubtask?.additionalLinks ?? [],
        },
    });

    async function handleImageUpload(file: File): Promise<string> {
        const result = await uploadFile({
            file,
            type: UPLOAD_TYPES.EDITOR_IMAGE,
        });
        if (!result.readUrl) {
            throw new Error("Upload failed: no URL returned");
        }
        return result.readUrl;
    }

    async function onSubmit(data: CreateTemplateSubtaskSchema) {
        const toast = new ToastNotification(
            isEditing ? "update-template-subtask" : "create-template-subtask"
        );

        try {
            setIsSubmitting(true);
            toast.loading(isEditing ? "Updating subtask" : "Adding subtask");

            if (isEditing && existingSubtask) {
                const response = await updateSubtask({
                    templateId,
                    subtaskId: existingSubtask.id,
                    ...data,
                });
                if (!response.success) throw new Error(response.message);
            } else {
                const response = await createSubtask({
                    templateId,
                    ...data,
                });
                if (!response.success) throw new Error(response.message);
            }

            toast.success(
                isEditing
                    ? "Subtask updated successfully!"
                    : "Subtask added successfully!"
            );
            methods.reset();
            onSaved();
            onClose();
        } catch (error) {
            toast.error(
                isEditing
                    ? "Failed to update subtask"
                    : "Failed to add subtask",
                { description: getErrorMessage(error) }
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
            {open && (
                <FormProvider {...methods}>
                    <GlassDialogContent
                        title={
                            isEditing
                                ? "Edit Subtask"
                                : "Add Subtask to Template"
                        }
                        icon={<CheckSquare className="size-5" />}
                        maxWidth="4xl"
                        onCancel={onClose}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText={
                            isEditing ? "Update Subtask" : "Add Subtask"
                        }
                        isSubmitting={isSubmitting}
                    >
                        <SubtemplateFormFields
                            existingSubtask={existingSubtask}
                            onImageUpload={handleImageUpload}
                        />
                    </GlassDialogContent>
                </FormProvider>
            )}
        </Dialog>
    );
}

function SubtemplateFormFields({
    existingSubtask,
    onImageUpload,
}: {
    existingSubtask?: TemplateSubtask;
    onImageUpload: (file: File) => Promise<string>;
}) {
    const {
        register,
        formState: { errors },
        control,
        setValue,
        watch,
    } = useFormContext();

    const watchedStartDate = watch("startDate");
    const startTime = watch("startTime");
    const endTime = watch("endTime");

    const estimatedHours = useMemo(() => {
        return calculateEstimatedHours(startTime, endTime);
    }, [startTime, endTime]);

    useEffect(() => {
        if (startTime && endTime && estimatedHours !== null) {
            setValue("estimatedHours", estimatedHours);
        }
    }, [estimatedHours, setValue, startTime, endTime]);

    return (
        <div className="flex flex-col gap-6">
            {/* Basic Information */}
            <GlassFormSection
                title="Basic Information"
                description="Set the basic information for this subtask"
            >
                <div className="grid grid-cols-2 gap-6">
                    {/* Title */}
                    <GlassInputField
                        label="Title"
                        placeholder="Enter subtask title"
                        defaultValue={existingSubtask?.title}
                        register={register}
                        error={errors.title?.message as string}
                        name="title"
                        required
                    />

                    {/* Empty cell for alignment */}
                    <div />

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
                                        id="subtask-isUrgent"
                                        checked={field.value}
                                        onCheckedChange={(checked) =>
                                            field.onChange(Boolean(checked))
                                        }
                                    />
                                )}
                            />
                            <Label
                                htmlFor="subtask-isUrgent"
                                className="text-sm font-medium"
                            >
                                Mark as Urgent
                            </Label>
                        </div>
                    </div>

                    {/* Is Billable */}
                    <div className="flex flex-col gap-2">
                        <Label className="text-card-foreground text-sm font-semibold">
                            Billing
                        </Label>
                        <div className="bg-card/20 border-border/30 flex items-center gap-3 rounded-lg border p-3">
                            <Controller
                                control={control}
                                name="isBillable"
                                render={({ field }) => (
                                    <Checkbox
                                        id="subtask-isBillable"
                                        checked={
                                            field.value === undefined
                                                ? true
                                                : field.value
                                        }
                                        onCheckedChange={(checked) =>
                                            field.onChange(!!checked)
                                        }
                                    />
                                )}
                            />
                            <Label
                                htmlFor="subtask-isBillable"
                                className="text-sm font-medium"
                            >
                                Billed Task
                            </Label>
                        </div>
                    </div>
                </div>
            </GlassFormSection>

            {/* Start and Due Date */}
            <GlassFormSection
                title="Start and Due Date"
                description="Set the start and due date for this subtask — provide both or neither"
            >
                <div className="grid grid-cols-2 gap-6">
                    <GlassDateField
                        name="startDate"
                        label="Start Date"
                        control={control}
                        error={errors.startDate?.message as string}
                        onDateSelect={(date: Date | undefined) => {
                            const iso = date
                                ? formatToLocalDateString(date)
                                : "";
                            setValue("startDate", iso || null, {
                                shouldValidate: true,
                            });
                        }}
                        defaultValue={existingSubtask?.startDate ?? undefined}
                    />

                    <GlassDateField
                        name="dueDate"
                        label="Due Date"
                        control={control}
                        error={errors.dueDate?.message as string}
                        onDateSelect={(date: Date | undefined) => {
                            const iso = date
                                ? formatToLocalDateString(date)
                                : "";
                            setValue("dueDate", iso || null, {
                                shouldValidate: true,
                            });
                        }}
                        defaultValue={existingSubtask?.dueDate ?? undefined}
                        disabledDates={
                            watchedStartDate
                                ? (date) => {
                                      const [y, m, d] = watchedStartDate
                                          .split("-")
                                          .map(Number);
                                      const start = new Date(y, m - 1, d);
                                      start.setHours(0, 0, 0, 0);
                                      return date < start;
                                  }
                                : undefined
                        }
                    />
                </div>
            </GlassFormSection>

            {/* Scheduling */}
            <GlassFormSection
                title="Scheduling"
                description="Set time slots and estimated duration for this subtask (optional)"
            >
                <div className="grid grid-cols-2 items-start gap-6">
                    <div className="flex items-start gap-2">
                        <div className="flex-1">
                            <GlassSelectField
                                key={`startTime-${startTime ?? "empty"}`}
                                name="startTime"
                                label="Start Time (Optional)"
                                placeholder="Select start time"
                                control={control}
                                error={errors.startTime?.message as string}
                                options={TIME_SLOTS}
                                onValueChange={(value) => {
                                    setValue(
                                        "startTime",
                                        value === CLEAR_TIME_VALUE
                                            ? null
                                            : value
                                    );
                                }}
                            />
                        </div>
                        {startTime && (
                            <button
                                type="button"
                                onClick={() =>
                                    setValue("startTime", null, {
                                        shouldValidate: true,
                                    })
                                }
                                className="text-muted-foreground hover:text-destructive mb-[2px] mt-6 flex h-10 items-center justify-center rounded-md p-2 transition-colors"
                                title="Clear start time"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="flex items-start gap-2">
                        <div className="flex-1">
                            <GlassSelectField
                                key={`endTime-${endTime ?? "empty"}`}
                                name="endTime"
                                label="End Time (Optional)"
                                placeholder="Select end time"
                                control={control}
                                error={errors.endTime?.message as string}
                                options={TIME_SLOTS}
                                onValueChange={(value) => {
                                    setValue(
                                        "endTime",
                                        value === CLEAR_TIME_VALUE
                                            ? null
                                            : value
                                    );
                                }}
                            />
                        </div>
                        {endTime && (
                            <button
                                type="button"
                                onClick={() =>
                                    setValue("endTime", null, {
                                        shouldValidate: true,
                                    })
                                }
                                className="text-muted-foreground hover:text-destructive mb-[2px] mt-6 flex h-10 items-center justify-center rounded-md p-2 transition-colors"
                                title="Clear end time"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                </div>

                <div className="mt-4">
                    {startTime && endTime ? (
                        <div className="flex flex-col gap-2">
                            <Label className="text-card-foreground text-sm font-semibold">
                                Estimated Duration
                            </Label>
                            <div className="bg-card/20 border-border/30 flex h-10 items-center gap-2 rounded-lg border px-3">
                                <Clock
                                    size={16}
                                    className="text-muted-foreground"
                                />
                                <span className="text-foreground text-sm font-medium">
                                    {formatHours(estimatedHours)}
                                </span>
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Auto-calculated from start and end time
                            </p>
                        </div>
                    ) : (
                        <GlassSelectField
                            name="estimatedHours"
                            label="Estimated Duration"
                            placeholder="Select duration"
                            control={control}
                            error={errors.estimatedHours?.message as string}
                            options={DURATION_OPTIONS}
                        />
                    )}
                </div>
            </GlassFormSection>

            {/* Description */}
            <GlassFormSection>
                <Label className="mb-2" htmlFor="description">
                    Description
                </Label>
                <RichTextEditor
                    defaultValue={existingSubtask?.description ?? ""}
                    onChange={(value) => setValue("description", value)}
                    enableImageUpload
                    enableTables
                    onImageUpload={onImageUpload}
                />
            </GlassFormSection>

            {/* Assignees */}
            <GlassFormSection
                title="Assignees"
                description="Assign default users for this subtask (optional)"
            >
                <div className="flex w-full flex-col gap-2">
                    <Label htmlFor="assignees">Assignees</Label>
                    <SelectUsers
                        onValueChange={(value) => setValue("assignees", value)}
                        defaultValue={
                            existingSubtask?.assignees?.map((a) => a.id) ?? []
                        }
                    />
                </div>
            </GlassFormSection>

            {/* Additional Links */}
            <AdditionalLinks />
        </div>
    );
}
