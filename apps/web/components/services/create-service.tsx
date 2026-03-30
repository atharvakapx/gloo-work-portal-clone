"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateService } from "@/hooks/services/useCreateService";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createServiceSchema,
    type CreateServiceSchema,
} from "@gloo-work-portal/validators/service";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ServiceForm } from "./service-form";

export function CreateService({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateService();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm<CreateServiceSchema>({
        resolver: zodResolver(createServiceSchema),
    });

    async function onSubmit(data: CreateServiceSchema) {
        const toast = new ToastNotification("create-category");

        try {
            setIsSubmitting(true);
            toast.loading("Creating service");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Service created successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create service", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button variant="outline" type="button">
                        <Plus className="mr-2 size-4" /> Add Service
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New Service"
                            icon={<Plus className="size-5" />}
                            maxWidth="4xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Create Service"
                            isSubmitting={isSubmitting}
                        >
                            <ServiceForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
