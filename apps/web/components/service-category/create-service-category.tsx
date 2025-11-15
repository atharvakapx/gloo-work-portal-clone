"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateServiceCategory } from "@/hooks/service-categories/useCreateServiceCategory";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createServiceCategorySchema,
    type CreateServiceCategorySchema,
} from "@gloo-work-portal/validators/service-category";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ServiceCategoryForm } from "./service-category-form";

export function CreateServiceCategory({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateServiceCategory();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm<CreateServiceCategorySchema>({
        resolver: zodResolver(createServiceCategorySchema),
    });

    async function onSubmit(data: CreateServiceCategorySchema) {
        const toast = new ToastNotification("create-service-category");

        try {
            setIsSubmitting(true);
            toast.loading("Creating service category");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Service category created successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create service category", {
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
                        <Plus className="mr-2 size-4" /> Add Service Category
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New Service Category"
                            icon={<Plus className="size-5" />}
                            maxWidth="xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Create Category"
                            isSubmitting={isSubmitting}
                        >
                            <ServiceCategoryForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
