"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateLead } from "@/hooks/leads/useCreateLead";
import {
    LEAD_CLASSIFICATION,
    LEAD_STATUS,
    LEAD_TYPE,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createLeadSchema,
    type CreateLeadSchema,
} from "@gloo-work-portal/validators/lead";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Target } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { LeadForm } from "./lead-form";

export function CreateLead({
    className,
    defaultOpen = false,
    onOpenChange: onOpenChangeProp,
    ...props
}: React.ComponentProps<"div"> & {
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
}) {
    const { mutateAsync } = useCreateLead();
    const [open, setOpen] = useState(defaultOpen);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm({
        resolver: zodResolver(createLeadSchema),
        defaultValues: {
            status: LEAD_STATUS.NEW,
            classification: LEAD_CLASSIFICATION.PROJECT,
            type: LEAD_TYPE.PITCH,
            confidence: 50,
            estimatedCost: null,
            estimatedValue: null,
        },
    });

    async function onSubmit(data: CreateLeadSchema) {
        const toast = new ToastNotification("create-lead");

        try {
            setIsSubmitting(true);
            toast.loading("Creating lead");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Lead saved successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create lead", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex", className)} {...props}>
            <Dialog
                open={open}
                onOpenChange={(v) => {
                    setOpen(v);
                    onOpenChangeProp?.(v);
                }}
            >
                <DialogTrigger asChild>
                    <Button variant="outline" type="button">
                        <Plus className="mr-2 size-4" /> Add Lead
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New Lead"
                            icon={<Target className="size-5" />}
                            maxWidth="4xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Create Lead"
                            isSubmitting={isSubmitting}
                        >
                            <LeadForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
