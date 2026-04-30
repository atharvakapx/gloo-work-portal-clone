"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useDeleteTimeEntry } from "@/hooks/time-entry/useDeleteTimeEntry";
import { useUpdateTimeEntry } from "@/hooks/time-entry/useUpdateTimeEntry";
import { useSession } from "@/lib/auth";
import { isDelegatedTimeEntry } from "@/lib/calendar";
import type { TimeEntry } from "@gloo-work-portal/api-types";
import { TIME_ENTRY_TYPES, USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogClose } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { normalizeToLocalDateInputString } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateTimeEntrySchema,
    type UpdateTimeEntrySchema,
} from "@gloo-work-portal/validators/time-entry";
import { zodResolver } from "@hookform/resolvers/zod";
import { FolderOpen, Trash2 } from "lucide-react";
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
    const { mutateAsync: deleteEntry, isPending: isDeleting } =
        useDeleteTimeEntry();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const isLeaveEntry = defaultData.type === TIME_ENTRY_TYPES.LEAVE;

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

    async function handleDelete() {
        const toast = new ToastNotification("delete-time-entry");
        try {
            toast.loading("Deleting time entry...");
            const response = await deleteEntry(defaultData.id);
            if (!response.success) {
                throw new Error(response.message);
            }
            toast.success("Time entry deleted successfully!");
            setIsDeleteDialogOpen(false);
            closeHandler();
        } catch (error) {
            toast.error("Failed to delete time entry", {
                description: getErrorMessage(error),
            });
        }
    }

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
                    const newDateValue = data.date
                        ? normalizeToLocalDateInputString(String(data.date))
                        : "";

                    const oldDate = defaultData.date
                        ? normalizeToLocalDateInputString(defaultData.date)
                        : "";

                    if (newDateValue !== oldDate && newDateValue !== "") {
                        Object.assign(updatedFields, { [key]: data.date });
                    }
                    continue;
                }

                // durationInHours is a number on the form but stored as a
                // numeric string on TimeEntry; compare both as numbers.
                if (key === "durationInHours") {
                    const newDuration = Number(data.durationInHours);
                    const oldDuration = Number(defaultData.durationInHours);
                    if (newDuration !== oldDuration) {
                        Object.assign(updatedFields, {
                            durationInHours: newDuration,
                        });
                    }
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
                        title={
                            isDelegatedTimeEntry(defaultData)
                                ? `Update Entry · Assigned by ${defaultData.createdBy.name}`
                                : "Update Entry"
                        }
                        icon={<FolderOpen className="size-5" />}
                        maxWidth="4xl"
                        footer={
                            <div className="flex w-full items-center justify-between">
                                <div>
                                    {!isLeaveEntry && (
                                        <Button
                                            variant="destructive"
                                            onClick={() =>
                                                setIsDeleteDialogOpen(true)
                                            }
                                            disabled={isDeleting}
                                        >
                                            <Trash2 className="mr-2 size-4" />
                                            Delete
                                        </Button>
                                    )}
                                </div>
                                <div className="flex gap-3">
                                    <DialogClose asChild>
                                        <Button
                                            variant="outline"
                                            className="bg-card/30 hover:bg-card/50"
                                        >
                                            Cancel
                                        </Button>
                                    </DialogClose>
                                    <Button
                                        onClick={methods.handleSubmit(onSubmit)}
                                        disabled={isSubmitting}
                                        className="bg-primary hover:bg-primary/90 shadow-lg"
                                    >
                                        {isSubmitting
                                            ? "Saving..."
                                            : "Save Changes"}
                                    </Button>
                                </div>
                            </div>
                        }
                    >
                        <TimeEntryForm
                            defaultData={defaultData}
                            userId={defaultData.user.id}
                        />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>

            <AlertDialog
                open={isDeleteDialogOpen}
                onOpenChange={setIsDeleteDialogOpen}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Time Entry</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete{" "}
                            <span className="font-semibold">
                                &quot;{defaultData.title}&quot;
                            </span>
                            ? This will remove the time entry.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
