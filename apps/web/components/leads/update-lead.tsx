"use client";

import { useUpdateLead } from "@/hooks/leads/useUpdateLead";
import type { Lead } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateLeadSchema,
    type UpdateLeadSchema,
} from "@gloo-work-portal/validators/lead";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { LeadForm } from "./lead-form";

type Props = {
    open: boolean;
    defaultData: Lead;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function UpdateLead({
    defaultData,
    setOpen,
    open,
    className,
    ...props
}: Props) {
    const { mutateAsync } = useUpdateLead();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm({
        resolver: zodResolver(updateLeadSchema),
    });

    useEffect(() => {
        if (defaultData) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, ...rest } = defaultData;

            const cleaned = JSON.parse(JSON.stringify(rest)); // removes nulls

            methods.reset(cleaned);
        }
    }, [defaultData, open]); // eslint-disable-line

    async function onSubmit(data: UpdateLeadSchema) {
        const toast = new ToastNotification("update-lead");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        type UpdateLeadKey = keyof UpdateLeadSchema;
        const updatedFields: Partial<UpdateLeadSchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdateLeadKey;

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
            const payload: Partial<UpdateLeadSchema> & { id: string } = {
                ...updatedFields,
                id: defaultData.id,
            };

            toast.loading("Updating lead");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Lead updated successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to update lead", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Update Lead</DialogTitle>
                            </DialogHeader>

                            <LeadForm defaultData={defaultData} />

                            <DialogFooter className="mt-4">
                                <DialogClose asChild>
                                    <Button ref={closeRef} variant="outline">
                                        Cancel
                                    </Button>
                                </DialogClose>

                                <Button type="submit">Save changes</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
