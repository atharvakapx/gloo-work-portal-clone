"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateTimeEntry } from "@/hooks/time-entry/useCreateTimeEntry";
import { useSession } from "@/lib/auth";
import type { DateSelectArg } from "@fullcalendar/core/index.js";
import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_STATUS,
    TIME_ENTRY_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getDateDifferenceInHours } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createTimeEntrySchema,
    type CreateTimeEntrySchema,
} from "@gloo-work-portal/validators/time-entry";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { TimeEntryForm } from "./time-entry-form";

type Props = {
    open: boolean;
    setOpen: (open: boolean) => void;
    onCreate?: (id: string, title: string) => void;
    selectInfo: DateSelectArg;
    userId: string;
} & React.ComponentProps<"div">;

export function CreateTimeEntry({
    setOpen,
    open,
    userId,
    onCreate,
    selectInfo,
    className,
    ...props
}: Props) {
    const { data: session } = useSession();
    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;
    const { mutateAsync } = useCreateTimeEntry();

    const [isSubmitting, setIsSubmitting] = useState(false);

    // Use local date methods to prevent timezone shift issues
    // selectInfo.start and selectInfo.end are already in local timezone from FullCalendar
    const localStart = new Date(selectInfo.start);
    const localEnd = new Date(selectInfo.end);

    // Format date using local methods to avoid UTC conversion
    const formatLocalDateOnly = (date: Date): string => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };

    // Format time using local methods
    const formatLocalTime = (date: Date): string => {
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");
        const seconds = String(date.getSeconds()).padStart(2, "0");
        return `${hours}:${minutes}:${seconds}`;
    };

    const timeDiffInHours = getDateDifferenceInHours(localEnd, localStart);
    const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const methods = useForm({
        resolver: zodResolver(createTimeEntrySchema),
        defaultValues: {
            status: TIME_ENTRY_STATUS.DRAFT,
            type: TIME_ENTRY_TYPES.MEETING,
            category: TIME_ENTRY_CATEGORIES.RETAINERS,
            allDay: selectInfo?.allDay,
            date: formatLocalDateOnly(localStart), // YYYY-MM-DD in local timezone
            startTime: formatLocalTime(localStart), // HH:MM:SS in local timezone
            endTime: formatLocalTime(localEnd), // HH:MM:SS in local timezone
            timezone: userTimezone,
            durationInHours: timeDiffInHours,
            userId,
            additionalLinks: [],
        },
    });

    useEffect(() => {
        if (open && selectInfo) {
            // Use local date methods to prevent timezone shift issues
            const localStart = new Date(selectInfo.start);
            const localEnd = new Date(selectInfo.end);

            // Format date using local methods to avoid UTC conversion
            const formatLocalDateOnly = (date: Date): string => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, "0");
                const day = String(date.getDate()).padStart(2, "0");
                return `${year}-${month}-${day}`;
            };

            // Format time using local methods
            const formatLocalTime = (date: Date): string => {
                const hours = String(date.getHours()).padStart(2, "0");
                const minutes = String(date.getMinutes()).padStart(2, "0");
                const seconds = String(date.getSeconds()).padStart(2, "0");
                return `${hours}:${minutes}:${seconds}`;
            };

            const timeDiff = getDateDifferenceInHours(localEnd, localStart);
            const userTimezone =
                Intl.DateTimeFormat().resolvedOptions().timeZone;

            methods.reset({
                status: TIME_ENTRY_STATUS.DRAFT,
                type: TIME_ENTRY_TYPES.TASK,
                category: TIME_ENTRY_CATEGORIES.RETAINERS,
                allDay: selectInfo.allDay,
                date: formatLocalDateOnly(localStart),
                startTime: formatLocalTime(localStart),
                endTime: formatLocalTime(localEnd),
                timezone: userTimezone,
                durationInHours: timeDiff,
                userId,
                additionalLinks: [],
            });
        }
    }, [open, selectInfo]); // eslint-disable-line

    async function onSubmit(data: CreateTimeEntrySchema) {
        const toast = new ToastNotification("create-time-entry");

        // Check if time entry is in the past (only for non-admins)
        // Skip time-based check for unscheduled entries (no startTime)
        if (!isAdmin) {
            const now = new Date();
            const entryDate = new Date(data.date);

            // Only check time if startTime is provided (not unscheduled)
            if (data.startTime) {
                const [hours, minutes] = data.startTime.split(":").map(Number);
                entryDate.setHours(hours, minutes || 0, 0, 0);
            }

            if (data.allDay || data.isUnscheduled) {
                const entryDateOnly = new Date(entryDate);
                entryDateOnly.setHours(0, 0, 0, 0);
                const today = new Date(now);
                today.setHours(0, 0, 0, 0);

                if (entryDateOnly < today) {
                    toast.error("Cannot create time entries in the past", {
                        description:
                            "Only admins can create time entries for past dates.",
                    });
                    return;
                }
            } else {
                if (entryDate < now) {
                    toast.error("Cannot create time entries in the past", {
                        description:
                            "Only admins can create time entries for past times.",
                    });
                    return;
                }
            }
        }

        try {
            setIsSubmitting(true);
            toast.loading("Creating Time Entry");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Time Entry created successfully!");
            onCreate?.(response.result.id, data.title);
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create time entry", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <GlassDialogContent
                        title="Add Entry"
                        icon={<Plus className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => {
                            setOpen(false);
                            methods.reset();
                        }}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Create Entry"
                        isSubmitting={isSubmitting}
                    >
                        <TimeEntryForm />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
