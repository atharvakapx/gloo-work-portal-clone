"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateTimeEntry } from "@/hooks/time-entry/useCreateTimeEntry";
import type { DateSelectArg } from "@fullcalendar/core/index.js";
import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_STATUS,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import {
    formatDateOnly,
    formatTime,
    getDateDifferenceInHours,
} from "@gloo-work-portal/utils/date";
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
    const { mutateAsync } = useCreateTimeEntry();

    const [isSubmitting, setIsSubmitting] = useState(false);

    const timeDiffInHours = getDateDifferenceInHours(
        selectInfo.end,
        selectInfo.start
    );

    const methods = useForm({
        resolver: zodResolver(createTimeEntrySchema),
        defaultValues: {
            status: TIME_ENTRY_STATUS.DRAFT,
            type: TIME_ENTRY_TYPES.TASK,
            category: TIME_ENTRY_CATEGORIES.RETAINERS,
            allDay: selectInfo?.allDay,
            date: formatDateOnly(selectInfo.start), // YYYY-MM-DD
            startTime: formatTime(selectInfo.start), // HH:MM:SS
            endTime: formatTime(selectInfo.end), // HH:MM:SS
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            durationInHours: timeDiffInHours,
            userId,
        },
    });

    console.log({ userId });
    console.log(methods.formState.errors);

    useEffect(() => {
        if (open && selectInfo) {
            methods.reset({
                status: TIME_ENTRY_STATUS.DRAFT,
                type: TIME_ENTRY_TYPES.TASK,
                category: TIME_ENTRY_CATEGORIES.RETAINERS,
                allDay: selectInfo.allDay,
                date: formatDateOnly(selectInfo.start),
                startTime: formatTime(selectInfo.start),
                endTime: formatTime(selectInfo.end),
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                durationInHours: timeDiffInHours,
                userId,
            });
        }
    }, [open, selectInfo]); // eslint-disable-line

    async function onSubmit(data: CreateTimeEntrySchema) {
        const toast = new ToastNotification("create-time-entry");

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
