"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useUpdateTimeEntry } from "@/hooks/time-entry/useUpdateTimeEntry";
import { useSession } from "@/lib/auth";
import type { TimeEntry } from "@gloo-work-portal/api-types";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import {
    normalizeToLocalDateInputString,
    toUTCDateOnlyISOString,
} from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateTimeEntrySchema,
    type UpdateTimeEntrySchema,
} from "@gloo-work-portal/validators/time-entry";
import { zodResolver } from "@hookform/resolvers/zod";
import { FolderOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { TimeEntryForm } from "./time-entry-form";

type Props = {
    defaultData: TimeEntry;
    closeHandler: () => void;
    open: boolean;
} & React.ComponentProps<"div">;

export function UpdateTimeEntry({
    defaultData,
    closeHandler,
    open,
    className,
    ...props
}: Props) {
    const { data: session } = useSession();
    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;
    const { mutateAsync } = useUpdateTimeEntry();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm({
        resolver: zodResolver(updateTimeEntrySchema),
        defaultValues: {
            ...defaultData,
            date: normalizeToLocalDateInputString(defaultData.date),
            description: defaultData?.description ?? undefined,
            durationInHours: parseFloat(defaultData.durationInHours),
            additionalLinks: defaultData?.additionalLinks ?? [],
        },
    });

    useEffect(() => {
        if (defaultData) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, ...rest } = defaultData;

            const cleaned = JSON.parse(JSON.stringify(rest)); // removes nulls

            // 🔥 Fix type: explicitly parse duration back to number
            if (cleaned.durationInHours) {
                cleaned.durationInHours = parseFloat(cleaned.durationInHours);
            }

            if (cleaned.date) {
                cleaned.date = normalizeToLocalDateInputString(cleaned.date);
            }

            methods.reset(cleaned);
        }
    }, [defaultData, open]); // eslint-disable-line

    async function onSubmit(data: UpdateTimeEntrySchema) {
        const toast = new ToastNotification("update-time-entry");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        type UpdateKey = keyof UpdateTimeEntrySchema;
        const updatedFields: Partial<UpdateTimeEntrySchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdateKey;

                // Special handling for date field - normalize both values for comparison
                if (key === "date") {
                    // Extract date-only string (YYYY-MM-DD) from form data
                    // We need to compare the date as the user sees it, not as it's stored
                    let newDateValue = "";
                    if (data.date) {
                        if (data.date instanceof Date) {
                            // Use UTC methods to get date components consistently across timezones
                            // This ensures "2025-12-05" is always compared as Dec 5, regardless of timezone
                            // parseISO treats date-only strings as UTC midnight, so we use UTC methods
                            const year = data.date.getUTCFullYear();
                            const month = String(
                                data.date.getUTCMonth() + 1
                            ).padStart(2, "0");
                            const day = String(data.date.getUTCDate()).padStart(
                                2,
                                "0"
                            );
                            newDateValue = `${year}-${month}-${day}`;
                        } else {
                            // If it's already a string, normalize it
                            newDateValue = normalizeToLocalDateInputString(
                                String(data.date)
                            );
                        }
                    }

                    // Extract date-only string from original data (already in YYYY-MM-DD format)
                    const oldDate = defaultData.date
                        ? normalizeToLocalDateInputString(defaultData.date)
                        : "";

                    // Only include date in payload if it actually changed
                    // If dates match, skip it entirely to avoid timezone conversion issues
                    if (newDateValue !== oldDate && newDateValue !== "") {
                        // When date has changed, convert Date object to UTC date-only ISO string
                        // This preserves the date correctly regardless of timezone
                        const dateToSend =
                            data.date instanceof Date
                                ? toUTCDateOnlyISOString(data.date)
                                : data.date;
                        Object.assign(updatedFields, { [key]: dateToSend });
                    }
                    // If date hasn't changed, skip it entirely (don't include in payload)
                    continue;
                }

                // Normalize values for comparison
                const newValue = normalize(data[key]);

                // Access defaultData with the specific key
                const oldValue = normalize(
                    defaultData[key as keyof typeof defaultData]
                );

                // If the values are different, add it to the updatedFields object
                if (newValue !== oldValue) {
                    // Create a temporary object with the correct key-value pair
                    const update = { [key]: data[key] };
                    // Use Object.assign to merge the new key-value pair.
                    // This is safer than direct assignment with dynamic keys.
                    Object.assign(updatedFields, update);
                }
            }
        }

        // If nothing changed, notify and exit
        if (Object.keys(updatedFields).length === 0) {
            toast.info("No changes detected.");
            return;
        }

        // Check if updated time entry is in the past (only for non-admins)
        if (!isAdmin) {
            const now = new Date();
            const updatedDate = updatedFields.date
                ? new Date(updatedFields.date)
                : new Date(defaultData.date);
            const updatedStartTime =
                updatedFields.startTime || defaultData.startTime;
            const updatedAllDay =
                updatedFields.allDay !== undefined
                    ? updatedFields.allDay
                    : defaultData.allDay;

            if (updatedStartTime) {
                const [hours, minutes] = updatedStartTime
                    .split(":")
                    .map(Number);
                updatedDate.setHours(hours, minutes || 0, 0, 0);

                if (updatedAllDay) {
                    const entryDateOnly = new Date(updatedDate);
                    entryDateOnly.setHours(0, 0, 0, 0);
                    const today = new Date(now);
                    today.setHours(0, 0, 0, 0);

                    if (entryDateOnly < today) {
                        toast.error("Cannot update time entries to the past", {
                            description:
                                "Only admins can update time entries to past dates.",
                        });
                        return;
                    }
                } else {
                    if (updatedDate < now) {
                        toast.error("Cannot update time entries to the past", {
                            description:
                                "Only admins can update time entries to past times.",
                        });
                        return;
                    }
                }
            }
        }

        try {
            setIsSubmitting(true);
            // Explicitly exclude date from payload if it wasn't in updatedFields
            // This prevents any accidental date inclusion that could cause timezone shifts
            const payload: Partial<UpdateTimeEntrySchema> & { id: string } = {
                ...updatedFields,
                durationInHours: parseFloat(defaultData.durationInHours),
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                id: defaultData.id,
            };

            // Ensure date is not included if it wasn't explicitly changed
            if (!("date" in updatedFields)) {
                delete payload.date;
            }

            toast.loading("Updating time entry");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Time entry updated successfully!");

            methods.reset();
            closeHandler();
        } catch (error) {
            toast.error("Failed to update time entry", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={closeHandler}>
                    <GlassDialogContent
                        title="Update Entry"
                        icon={<FolderOpen className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => closeHandler}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Save Changes"
                        isSubmitting={isSubmitting}
                    >
                        <TimeEntryForm defaultData={defaultData} />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
