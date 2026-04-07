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
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { TaskTemplateForm } from "./task-template-form";

type Props = {
    open: boolean;
    templateId: string;
    setOpen: (open: boolean) => void;
};

export function UpdateTaskTemplate({ templateId, setOpen, open }: Props) {
    const { data: templateData, isLoading } = useTaskTemplate(templateId, open);
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {open &&
                (isLoading || !templateData ? (
                    <GlassDialogContent
                        title="Edit Task Template"
                        icon={<Pencil className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                    >
                        <PageLoading />
                    </GlassDialogContent>
                ) : (
                    <UpdateTaskTemplateForm
                        templateData={templateData}
                        templateId={templateId}
                        setOpen={setOpen}
                    />
                ))}
        </Dialog>
    );
}

function UpdateTaskTemplateForm({
    templateData,
    templateId,
    setOpen,
}: {
    templateData: TaskTemplate;
    templateId: string;
    setOpen: (open: boolean) => void;
}) {
    const { mutateAsync } = useUpdateTaskTemplate();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm({
        resolver: zodResolver(updateTaskTemplateSchema),
        defaultValues: {
            name: templateData.name,
            categoryId: templateData.categoryId,
            clientId: templateData.clientId ?? undefined,
            description: templateData.description ?? "",
            estimatedHours: templateData.estimatedHours ?? undefined,
            additionalLinks: templateData.additionalLinks ?? [],
            assignees: templateData.assignees?.map((a) => a.id) ?? [],
            subtaskIds: templateData.subtasks?.map((s) => s.id) ?? [],
        },
    });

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
                <TaskTemplateForm defaultData={templateData} />
            </GlassDialogContent>
        </FormProvider>
    );
}
