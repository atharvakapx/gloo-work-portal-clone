"use client";

import { GlassDialogContent, GlassFormSection } from "@/components/ui/glass";
import { useCreateTimeEntry } from "@/hooks/time-entry/useCreateTimeEntry";
import type { Project } from "@gloo-work-portal/api-types";
import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_STATUS,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDateOnly } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { createTimeEntrySchema } from "@gloo-work-portal/validators/time-entry";
import { zodResolver } from "@hookform/resolvers/zod";
import { Clock, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { TimeInputFields } from "../time-manager/time-input-fields";
import { ProjectTimeEntryForm } from "./project-time-entry-form";
import { SelectProjectUsers } from "./select-project-users";
import { TimeEntryPreview } from "./time-entry-preview";

type Props = {
    open: boolean;
    setOpen: (open: boolean) => void;
    project: Project;
} & React.ComponentProps<"div">;

const extendedTimeEntrySchema = createTimeEntrySchema
    .omit({ userId: true })
    .extend({
        userIds: z
            .array(z.string())
            .min(1, "At least one user must be selected"),
    });

type ExtendedTimeEntrySchema = z.input<typeof extendedTimeEntrySchema>;

export function CreateTimeEntryFromProject({
    project,
    setOpen,
    open,
    className,
    ...props
}: Props) {
    const { mutateAsync } = useCreateTimeEntry();
    const [showPreview, setShowPreview] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    const defaultDate = formatDateOnly(new Date()); // YYYY-MM-DD format
    const defaultStartTime = "09:00:00";
    const defaultEndTime = "17:00:00";

    const methods = useForm<ExtendedTimeEntrySchema>({
        resolver: zodResolver(extendedTimeEntrySchema),
        defaultValues: {
            status: TIME_ENTRY_STATUS.DRAFT,
            type: TIME_ENTRY_TYPES.TASK,
            category: TIME_ENTRY_CATEGORIES.PROJECTS,
            allDay: false,
            date: defaultDate,
            startTime: defaultStartTime,
            endTime: defaultEndTime,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            durationInHours: 8,
            projectId: project.id,
            userIds: [],
            additionalLinks: [],
            isBillable: false,
            isHighPriority: false,
        },
    });

    useEffect(() => {
        if (open) {
            methods.reset({
                status: TIME_ENTRY_STATUS.DRAFT,
                type: TIME_ENTRY_TYPES.TASK,
                category: TIME_ENTRY_CATEGORIES.PROJECTS,
                allDay: false,
                date: formatDateOnly(new Date()),
                startTime: defaultStartTime,
                endTime: defaultEndTime,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                durationInHours: 8,
                projectId: project.id,
                userIds: [],
                additionalLinks: [],
                isBillable: false,
                isHighPriority: false,
            });
            setShowPreview(false);
        }
    }, [open, project.id]); // eslint-disable-line

    async function onSubmit(data: ExtendedTimeEntrySchema) {
        const toast = new ToastNotification("create-time-entry-from-project");

        // Validate that at least one user is selected
        if (!data.userIds || data.userIds.length === 0) {
            toast.error("Please select at least one user");
            return;
        }

        // Validate time range if not all-day
        if (!data.allDay && data.startTime && data.endTime) {
            const [startHour, startMin] = data.startTime.split(":").map(Number);
            const [endHour, endMin] = data.endTime.split(":").map(Number);

            const startMinutes = startHour * 60 + startMin;
            const endMinutes = endHour * 60 + endMin;

            if (endMinutes <= startMinutes) {
                toast.error("End time must be after start time");
                methods.setError("endTime", {
                    type: "manual",
                    message: "End time must be after start time",
                });
                return;
            }
        }

        // Show preview instead of submitting directly
        setShowPreview(true);
    }

    async function handleConfirmCreation() {
        const toast = new ToastNotification("create-time-entry-from-project");
        const formData = methods.getValues();

        if (!formData.userIds || formData.userIds.length === 0) {
            toast.error("Please select at least one user");
            return;
        }

        setIsCreating(true);

        try {
            const results: {
                success: number;
                failed: number;
                errors: string[];
            } = {
                success: 0,
                failed: 0,
                errors: [],
            };

            // Prepare base entry data
            // Ensure time strings are in HH:MM:SS format
            const formatTimeString = (time: string | undefined): string => {
                if (!time) return "00:00:00";
                // If already in HH:MM:SS format, return as is
                if (time.split(":").length === 3) return time;
                // If in HH:MM format, add :00
                if (time.split(":").length === 2) return `${time}:00`;
                return "00:00:00";
            };

            const baseEntryData = {
                title: formData.title,
                description: formData.description,
                type: formData.type,
                status: formData.status,
                category: formData.category,
                projectId: formData.projectId,
                taskId: formData.taskId,
                date: formData.date,
                startTime: formatTimeString(formData.startTime),
                endTime: formatTimeString(formData.endTime),
                timezone: formData.timezone,
                allDay: formData.allDay,
                durationInHours: formData.durationInHours,
                isBillable: formData.isBillable,
                hourlyRate: formData.hourlyRate,
                isHighPriority: formData.isHighPriority,
                color: formData.color,
                location: formData.location,
                meetingUrl: formData.meetingUrl,
                notes: formData.notes,
                additionalLinks: formData.additionalLinks,
                isRecurrenceException: false,
            };

            // Create entries for each selected user
            const createPromises = formData.userIds.map(async (userId) => {
                try {
                    const entryData = {
                        ...baseEntryData,
                        userId,
                    };

                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const response = await mutateAsync(entryData as any);
                    if (response.success) {
                        results.success++;
                    } else {
                        results.failed++;
                        results.errors.push(
                            `Failed to create entry for user ${userId}: ${response.message}`
                        );
                    }
                } catch (error) {
                    results.failed++;
                    const user = project.team?.find(
                        (t) => t.user.id === userId
                    );
                    results.errors.push(
                        `Failed to create entry for ${user?.user.name || userId}: ${getErrorMessage(error)}`
                    );
                }
            });

            await Promise.all(createPromises);

            if (results.failed === 0) {
                toast.success(
                    `Successfully created ${results.success} time ${results.success === 1 ? "entry" : "entries"}!`
                );
                methods.reset();
                setOpen(false);
                setShowPreview(false);
            } else if (results.success > 0) {
                toast.warning(
                    `Created ${results.success} ${results.success === 1 ? "entry" : "entries"}, but ${results.failed} ${results.failed === 1 ? "entry" : "entries"} failed.`,
                    {
                        description: results.errors.join("; "),
                    }
                );
            } else {
                toast.error("Failed to create time entries", {
                    description: results.errors.join("; "),
                });
            }
        } catch (error) {
            toast.error("Failed to create time entries", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsCreating(false);
        }
    }

    function handleCancelPreview() {
        setShowPreview(false);
    }

    const formData = methods.watch();

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <GlassDialogContent
                        title={
                            showPreview
                                ? "Review Time Entries"
                                : "Create Time Entries"
                        }
                        icon={<Clock className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => {
                            setOpen(false);
                            methods.reset();
                            setShowPreview(false);
                        }}
                        onSubmit={
                            showPreview
                                ? undefined
                                : // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                  methods.handleSubmit(onSubmit as any)
                        }
                        submitText={
                            showPreview ? undefined : "Continue to Review"
                        }
                        isSubmitting={false}
                    >
                        {showPreview ? (
                            <TimeEntryPreview
                                formData={
                                    formData as unknown as ExtendedTimeEntrySchema
                                }
                                project={project}
                                team={project.team || []}
                                onConfirm={handleConfirmCreation}
                                onCancel={handleCancelPreview}
                                isCreating={isCreating}
                            />
                        ) : (
                            <div className="flex w-full flex-col gap-6">
                                {/* User Selection */}
                                <GlassFormSection
                                    title="Select Team Members"
                                    description="Choose team members to assign time entries"
                                    icon={<Users className="size-5" />}
                                >
                                    <SelectProjectUsers
                                        team={project.team || []}
                                        defaultValue={formData.userIds}
                                    />
                                </GlassFormSection>

                                {/* Time Input Fields */}
                                <TimeInputFields />

                                {/* Form Fields */}
                                <ProjectTimeEntryForm projectId={project.id} />
                            </div>
                        )}
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
