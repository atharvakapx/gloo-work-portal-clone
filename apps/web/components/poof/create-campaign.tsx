"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateCampaign } from "@/hooks/campaigns/useCreateCampaign";
import {
    BILLING_STATUS,
    CAMPAIGN_STATUS,
    POOF_PROFIT_TYPES,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createCampaignSchema,
    type CreateCampaignSchema,
} from "@gloo-work-portal/validators/campaign";
import { zodResolver } from "@hookform/resolvers/zod";
import { Megaphone, Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { CampaignForm } from "./campaign-form";

export function CreateCampaign({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateCampaign();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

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
            setIsSubmitting(true);
            toast.loading("Creating campaign");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Campaign saved successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create campaign", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" type="button">
                            <Plus className="mr-2 size-4" /> Add Campaign
                        </Button>
                    </DialogTrigger>

                    <GlassDialogContent
                        title="Add New Campaign"
                        icon={<Megaphone className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Create Campaign"
                        isSubmitting={isSubmitting}
                    >
                        <CampaignForm />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
