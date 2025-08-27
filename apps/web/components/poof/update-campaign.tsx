"use client";

import { useUpdateCampaign } from "@/hooks/campaigns/useUpdateCampaign";
import type { Campaign } from "@gloo-work-portal/api-types";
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
    updateCampaignSchema,
    type UpdateCampaignSchema,
} from "@gloo-work-portal/validators/campaign";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { CampaignForm } from "./campaign-form";

type Props = {
    defaultData: Campaign;
    setOpen: (open: boolean) => void;
    open: boolean;
} & React.ComponentProps<"div">;

export function UpdateCampaign({
    defaultData,
    open,
    setOpen,
    className,
    ...props
}: Props) {
    const { mutateAsync } = useUpdateCampaign();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm({
        resolver: zodResolver(updateCampaignSchema),
    });

    useEffect(() => {
        if (defaultData) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, file, ...rest } = defaultData;

            const cleaned = JSON.parse(JSON.stringify(rest)); // removes nulls

            methods.reset(cleaned);
        }
    }, [defaultData, open]); // eslint-disable-line

    async function onSubmit(data: UpdateCampaignSchema) {
        const toast = new ToastNotification("update-campaign");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        type UpdateCampaignKey = keyof UpdateCampaignSchema;
        const updatedFields: Partial<UpdateCampaignSchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdateCampaignKey;

                const newValue = normalize(data[key]);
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

        console.log({ updatedFields });

        try {
            // return;
            const payload: Partial<UpdateCampaignSchema> & { id: string } = {
                ...updatedFields,
                id: defaultData.id,
            };

            toast.loading("Updating campaign");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Campaign updated successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to update campaign", {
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
                                <DialogTitle>Update Campaign</DialogTitle>
                            </DialogHeader>

                            <CampaignForm defaultData={defaultData} />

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
