import { AdditionalLinks } from "@/components/leads/additional-links";
import { SelectTemplate } from "@/components/shared/select-template";
import { SelectUsers } from "@/components/shared/select-users";
import { getTaskTemplateById } from "@/hooks/task-templates/useTaskTemplate";
import { uploadFile } from "@/hooks/uploads/useUploadFile";
import { useSession } from "@/lib/auth";
import type { Task, TemplateSubtask } from "@gloo-work-portal/api-types";
import {
    PROJECT_ACCESS_TYPES,
    TASK_STATUS,
    UPLOAD_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import type { ProjectAccessTypeValue } from "@gloo-work-portal/types/db";
import { Checkbox } from "@gloo-work-portal/ui/components/checkbox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { formatToLocalDateString } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { ChevronDown, ChevronRight, Clock, ListTodo, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { RichTextEditor } from "@/components/rich-description";
import {
    GlassDateField,
    GlassFormSection,
    GlassInputField,
    GlassSelectField,
} from "../ui/glass";

/**
 * Generate time slot options in 15-minute intervals
 * Starts from 10:00 AM (office hours) for convenience, with earlier times at the end
 */
function generateTimeSlots(): { value: string; label: string }[] {
    const slots: { value: string; label: string }[] = [];

    // Start from 10:00 AM (hour 10) and go to 23:45, then 00:00 to 09:45
    const startHour = 10;

    for (let i = 0; i < 24 * 4; i++) {
        // 96 slots (24 hours * 4 slots per hour)
        const totalSlots = i;
        const adjustedSlot = (startHour * 4 + totalSlots) % (24 * 4);
        const hour = Math.floor(adjustedSlot / 4);
        const minute = (adjustedSlot % 4) * 15;

        const hourStr = hour.toString().padStart(2, "0");
        const minuteStr = minute.toString().padStart(2, "0");
        const value = `${hourStr}:${minuteStr}`;

        // Format label as 12-hour time for better readability
        const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        const ampm = hour < 12 ? "AM" : "PM";
        const label = `${hour12}:${minuteStr} ${ampm}`;

        slots.push({ value, label });
    }

    return slots;
}

/**
 * Calculate estimated hours from start and end time
 */
function calculateEstimatedHours(
    startTime: string | null | undefined,
    endTime: string | null | undefined
): number | null {
    if (!startTime || !endTime) return null;

    const [startH, startM] = startTime.split(":").map(Number);
    const [endH, endM] = endTime.split(":").map(Number);

    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    // Handle cases where end time is before start time (invalid)
    if (endMinutes <= startMinutes) return null;

    const diffMinutes = endMinutes - startMinutes;
    return diffMinutes / 60;
}

/**
 * Format hours as a readable string
 */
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

/**
 * Generate duration options in 15-minute intervals (up to 8 hours)
 */
function generateDurationOptions(): { value: string; label: string }[] {
    const options: { value: string; label: string }[] = [];

    // 15 min to 8 hours in 15-min increments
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

// Sentinel value for clearing time selection
const CLEAR_TIME_VALUE = "__clear__";

// Generate time slots once
const TIME_SLOTS = [
    { value: CLEAR_TIME_VALUE, label: "No Time" },
    ...generateTimeSlots(),
];
const DURATION_OPTIONS = generateDurationOptions();

type TaskFormProps = {
    defaultData?: Task;
    projectId: string;
    userAccessType?: ProjectAccessTypeValue;
    currentUserId?: string;
};

export function TaskForm({
    defaultData,
    userAccessType,
    currentUserId,
}: TaskFormProps) {
    const { data: session } = useSession();
    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;
    // Team users can only assign to themselves
    const isTeamUser = userAccessType === PROJECT_ACCESS_TYPES.TEAM;
    const canSelectAssignees = !isTeamUser;
    const {
        register,
        formState: { errors },
        control,
        setValue,
        watch,
    } = useFormContext();

    const description = watch("description", defaultData?.description ?? "");
    const startTime = watch("startTime");
    const endTime = watch("endTime");

    // Auto-derive estimatedHours from start/end times — but ONLY when both are
    // set. Otherwise the user is picking a duration from the dropdown (or the
    // edit-modal reset just hydrated one); we must not clobber it with null.
    const estimatedHours = useMemo(() => {
        return calculateEstimatedHours(startTime, endTime);
    }, [startTime, endTime]);

    useEffect(() => {
        // Store as a string so it matches the dropdown's string option values
        // (e.g. "0.5"). Storing a number causes Radix Select to render no
        // selection and makes onSubmit's string-equality diff spuriously flag
        // the field as changed.
        if (startTime && endTime && estimatedHours !== null) {
            setValue("estimatedHours", estimatedHours.toString());
        }
    }, [estimatedHours, setValue, startTime, endTime]);

    // Auto-set current user as assignee for team users
    useEffect(() => {
        if (isTeamUser && currentUserId && !defaultData) {
            setValue("assignees", [currentUserId]);
        }
    }, [isTeamUser, currentUserId, setValue, defaultData]);

    // When a template is selected, fetch full data and populate form fields.
    // Components with internal state (TextEditor, SelectUsers) don't react to
    // setValue alone. Bumping templateKey forces them to remount with fresh values.
    const isCreateMode = !defaultData;
    const [templateKey, setTemplateKey] = useState(0);
    const [templateSubtasks, setTemplateSubtasks] = useState<TemplateSubtask[]>(
        []
    );
    const [subtasksExpanded, setSubtasksExpanded] = useState(false);
    const handleTemplateSelect = useCallback(
        async (templateId: string) => {
            const toast = new ToastNotification("apply-template");
            try {
                toast.loading("Applying template...");
                const template = await getTaskTemplateById(templateId);

                if (template.description) {
                    setValue("description", template.description);
                }
                if (template.estimatedHours) {
                    // Normalize "2.50" → "2.5" to match duration dropdown option values
                    const normalized = parseFloat(
                        template.estimatedHours
                    ).toString();
                    setValue("estimatedHours", normalized);
                }
                if (template.additionalLinks?.length) {
                    setValue("additionalLinks", template.additionalLinks);
                }
                if (template.assignees?.length && !isTeamUser) {
                    setValue(
                        "assignees",
                        template.assignees.map((a) => a.id)
                    );
                }

                // Handle template subtasks
                if (template.subtasks?.length) {
                    setTemplateSubtasks(template.subtasks);
                    setValue("templateId", template.id);
                } else {
                    setTemplateSubtasks([]);
                    setValue("templateId", undefined);
                }

                // Force remount of components with internal state
                setTemplateKey((prev) => prev + 1);

                toast.success("Template applied!");
            } catch (error) {
                toast.error("Failed to apply template", {
                    description: getErrorMessage(error),
                });
            }
        },
        [setValue, isTeamUser]
    );

    // Watch assignees so we can pass current value as defaultValue to SelectUsers on remount
    const watchedAssignees = watch("assignees", []) as string[];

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
                                        id="isBillable"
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
                                htmlFor="isBillable"
                                className="text-sm font-medium"
                            >
                                Billed Task
                            </Label>
                        </div>
                    </div>
                </div>
            </GlassFormSection>

            {/* Template Selector - Create mode only */}
            {isCreateMode && (
                <GlassFormSection
                    title="Use Template"
                    description="Optionally select a template to auto-fill description, assignees, estimated hours, and links"
                >
                    <SelectTemplate onSelect={handleTemplateSelect} />
                </GlassFormSection>
            )}

            {/* Template Subtasks - shown when a template with subtasks is applied */}
            {isCreateMode && templateSubtasks.length > 0 && (
                <GlassFormSection
                    title="Template Subtasks"
                    description="These subtasks will be created along with the task"
                    icon={<ListTodo className="size-5" />}
                >
                    <button
                        type="button"
                        className="flex w-full items-center gap-2 text-sm font-medium"
                        onClick={() => setSubtasksExpanded(!subtasksExpanded)}
                    >
                        {subtasksExpanded ? (
                            <ChevronDown className="size-4" />
                        ) : (
                            <ChevronRight className="size-4" />
                        )}
                        {templateSubtasks.length} subtask
                        {templateSubtasks.length !== 1 ? "s" : ""} from template
                    </button>

                    {subtasksExpanded && (
                        <div className="mt-3 space-y-2">
                            {templateSubtasks.map((subtask) => (
                                <div
                                    key={subtask.id}
                                    className="border-border rounded-md border p-3"
                                >
                                    <p className="text-sm font-medium">
                                        {subtask.title}
                                    </p>
                                    {subtask.estimatedHours && (
                                        <p className="text-muted-foreground text-xs">
                                            Est: {subtask.estimatedHours}h
                                        </p>
                                    )}
                                    {subtask.assignees &&
                                        subtask.assignees.length > 0 && (
                                            <p className="text-muted-foreground mt-1 text-xs">
                                                Assignees:{" "}
                                                {subtask.assignees
                                                    .map((a) => a.name)
                                                    .join(", ")}
                                            </p>
                                        )}
                                </div>
                            ))}
                        </div>
                    )}
                </GlassFormSection>
            )}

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
                                ? formatToLocalDateString(date)
                                : "";
                            setValue("startDate", iso);
                        }}
                        defaultValue={defaultData?.startDate ?? undefined}
                        disabledDates={
                            !isAdmin
                                ? (date) => {
                                      const today = new Date();
                                      today.setHours(0, 0, 0, 0);
                                      return date < today;
                                  }
                                : undefined
                        }
                        disablePastDates={!defaultData}
                    />

                    <GlassDateField
                        name="dueDate"
                        label="Due Date"
                        required
                        control={control}
                        error={errors.dueDate?.message as string}
                        onDateSelect={(date: Date | undefined) => {
                            const iso = date
                                ? formatToLocalDateString(date)
                                : "";
                            setValue("dueDate", iso);
                        }}
                        defaultValue={defaultData?.dueDate ?? undefined}
                        disablePastDates={!defaultData}
                    />
                </div>
            </GlassFormSection>

            {/* Scheduling - Time Manager Integration */}
            <GlassFormSection
                title="Scheduling"
                description="Set time slots and estimated duration for this task. Tasks without times will appear in 'No Time Slot' area."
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

                {/* Estimated Hours - Show dropdown if no times, show auto-calculated if times are set */}
                <div className="mt-4">
                    {startTime && endTime ? (
                        // Auto-calculated from times (read-only)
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
                        // Manual selection dropdown (15-min increments)
                        <GlassSelectField
                            key={`duration-${templateKey}`}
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

            {/* description */}
            <GlassFormSection>
                <Label className="mb-2" htmlFor="description">
                    Description
                </Label>

                <RichTextEditor
                    key={`description-${templateKey}`}
                    value={description}
                    onChange={(value) => setValue("description", value)}
                    enableImageUpload
                    enableTables
                    onImageUpload={handleImageUpload}
                />
            </GlassFormSection>

            {/* Assignees - Only show for Manager users, Team users are auto-assigned */}
            {canSelectAssignees ? (
                <GlassFormSection
                    title="Assignees"
                    description="Assign users to this task (at least one required)"
                >
                    <div className="flex w-full flex-col gap-2">
                        <Label htmlFor="assignees">
                            Assignees
                            <span className="ml-1 text-red-500">*</span>
                        </Label>

                        <SelectUsers
                            key={`assignees-${templateKey}`}
                            onValueChange={(value) =>
                                setValue("assignees", value)
                            }
                            defaultValue={
                                watchedAssignees.length > 0
                                    ? watchedAssignees
                                    : (defaultData?.assignees?.map(
                                          (a) => a.id
                                      ) ?? [])
                            }
                            defaultUsers={defaultData?.assignees}
                        />

                        {errors.assignees && (
                            <p className="text-sm text-red-500">
                                {errors.assignees.message as string}
                            </p>
                        )}
                    </div>
                </GlassFormSection>
            ) : (
                <GlassFormSection
                    title="Assignees"
                    description="This task will be assigned to you"
                >
                    <div className="bg-muted/50 text-muted-foreground rounded-lg border p-3 text-sm">
                        You will be automatically assigned to this task.
                    </div>
                </GlassFormSection>
            )}

            {/* Additional Links */}
            <AdditionalLinks key={`links-${templateKey}`} />
        </div>
    );
}
