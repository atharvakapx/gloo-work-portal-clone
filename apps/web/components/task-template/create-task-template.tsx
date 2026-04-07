"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateTaskTemplate } from "@/hooks/task-templates/useCreateTaskTemplate";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createTaskTemplateSchema,
    type CreateTaskTemplateSchema,
} from "@gloo-work-portal/validators/task-template";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { TaskTemplateForm } from "./task-template-form";

export function CreateTaskTemplate({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateTaskTemplate();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm({
        resolver: zodResolver(createTaskTemplateSchema),
        defaultValues: {
            additionalLinks: [],
            assignees: [],
            subtaskIds: [],
        },
    });

    async function onSubmit(data: CreateTaskTemplateSchema) {
        const toast = new ToastNotification("create-task-template");

        try {
            setIsSubmitting(true);
            toast.loading("Creating template");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Template created successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create template", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex shrink-0", className)} {...props}>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button variant="outline" type="button">
                        <Plus className="mr-2 size-4" /> Add Template
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New Task Template"
                            icon={<Plus className="size-5" />}
                            maxWidth="4xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Create Template"
                            isSubmitting={isSubmitting}
                        >
                            <TaskTemplateForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
