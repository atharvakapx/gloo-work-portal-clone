"use client";

import { useCreateCampaign } from "@/hooks/campaigns/useCreateCampaign";
import {
    BILLING_STATUS,
    CAMPAIGN_STATUS,
    POOF_PROFIT_TYPES,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createCampaignSchema,
    type CreateCampaignSchema,
} from "@gloo-work-portal/validators/campaign";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { CampaignForm } from "./campaign-form";

export function CreateCampaign({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateCampaign();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm({
        resolver: zodResolver(createCampaignSchema),
        defaultValues: {
            status: CAMPAIGN_STATUS.PENDING,
            billingStatus: BILLING_STATUS.UNBILLED,
            poofProfitType: POOF_PROFIT_TYPES.PERCENTAGE,
        },
    });

    async function onSubmit(data: CreateCampaignSchema) {
        const toast = new ToastNotification("create-campaign");

        try {
            toast.loading("Creating campaign");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Campaign saved successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to create campaign", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className={cn("flex", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" type="button">
                            <Plus /> Add Campaign
                        </Button>
                    </DialogTrigger>

                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Add New Campaign</DialogTitle>
                            </DialogHeader>

                            <CampaignForm />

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
