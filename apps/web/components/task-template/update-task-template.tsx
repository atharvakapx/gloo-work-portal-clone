"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useTaskTemplate } from "@/hooks/task-templates/useTaskTemplate";
import { useUpdateTaskTemplate } from "@/hooks/task-templates/useUpdateTaskTemplate";
import type { TaskTemplate } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateTaskTemplateSchema,
    type UpdateTaskTemplateSchema,
} from "@gloo-work-portal/validators/task-template";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { TaskTemplateForm } from "./task-template-form";

type Props = {
    open: boolean;
    templateId: string;
    setOpen: (open: boolean) => void;
};

export function UpdateTaskTemplate({ templateId, setOpen, open }: Props) {
    const { data: templateData, isLoading } = useTaskTemplate(templateId, open);
    const { mutateAsync } = useUpdateTaskTemplate();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm({
        resolver: zodResolver(updateTaskTemplateSchema),
    });

    useEffect(() => {
        if (templateData && open) {
            methods.reset({
                name: templateData.name,
                categoryId: templateData.categoryId,
                clientId: templateData.clientId ?? undefined,
                description: templateData.description ?? "",
                estimatedHours: templateData.estimatedHours ?? undefined,
                additionalLinks: templateData.additionalLinks ?? [],
                assignees: templateData.assignees?.map((a) => a.id) ?? [],
            });
        }
    }, [templateData, open, methods]);

    async function onSubmit(data: UpdateTaskTemplateSchema) {
        const toast = new ToastNotification("update-task-template");

        try {
            setIsSubmitting(true);
            toast.loading("Updating template");

            const response = await mutateAsync({
                ...data,
                id: templateId,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Template updated successfully!");
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update template", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {open && (
                <FormProvider {...methods}>
                    <GlassDialogContent
                        title="Edit Task Template"
                        icon={<Pencil className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Update Template"
                        isSubmitting={isSubmitting}
                    >
                        {isLoading ? (
                            <PageLoading />
                        ) : (
                            <TaskTemplateForm
                                defaultData={
                                    templateData as TaskTemplate | undefined
                                }
                            />
                        )}
                    </GlassDialogContent>
                </FormProvider>
            )}
        </Dialog>
    );
}
