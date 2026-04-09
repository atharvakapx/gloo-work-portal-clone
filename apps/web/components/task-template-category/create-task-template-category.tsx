"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateTaskTemplateCategory } from "@/hooks/task-template-categories/useCreateTaskTemplateCategory";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createTaskTemplateCategorySchema,
    type CreateTaskTemplateCategorySchema,
} from "@gloo-work-portal/validators/task-template-category";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { TaskTemplateCategoryForm } from "./task-template-category-form";

export function CreateTaskTemplateCategory({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateTaskTemplateCategory();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm<CreateTaskTemplateCategorySchema>({
        resolver: zodResolver(createTaskTemplateCategorySchema),
    });

    async function onSubmit(data: CreateTaskTemplateCategorySchema) {
        const toast = new ToastNotification("create-task-template-category");

        try {
            setIsSubmitting(true);
            toast.loading("Creating template category");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Template category created successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create template category", {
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
                        <Plus className="mr-2 size-4" /> Add Category
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New Template Category"
                            icon={<Plus className="size-5" />}
                            maxWidth="xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Create Category"
                            isSubmitting={isSubmitting}
                        >
                            <TaskTemplateCategoryForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
