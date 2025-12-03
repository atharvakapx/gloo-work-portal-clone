"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useUpdateTimeEntry } from "@/hooks/time-entry/useUpdateTimeEntry";
import type { TimeEntry } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { normalizeToLocalDateInputString } from "@gloo-work-portal/utils/date";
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

        try {
            setIsSubmitting(true);
            const payload: Partial<UpdateTimeEntrySchema> & { id: string } = {
                ...updatedFields,
                durationInHours: parseFloat(defaultData.durationInHours),
                id: defaultData.id,
            };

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
    console.log(methods.formState.errors);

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
