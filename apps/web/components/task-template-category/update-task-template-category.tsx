"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useUpdateTaskTemplateCategory } from "@/hooks/task-template-categories/useUpdateTaskTemplateCategory";
import type { TaskTemplateCategory } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateTaskTemplateCategorySchema,
    type UpdateTaskTemplateCategorySchema,
} from "@gloo-work-portal/validators/task-template-category";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { TaskTemplateCategoryForm } from "./task-template-category-form";

type Props = {
    open: boolean;
    defaultData: TaskTemplateCategory;
    setOpen: (open: boolean) => void;
};

export function UpdateTaskTemplateCategory({
    defaultData,
    setOpen,
    open,
}: Props) {
    const { mutateAsync } = useUpdateTaskTemplateCategory();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm({
        resolver: zodResolver(updateTaskTemplateCategorySchema),
    });

    useEffect(() => {
        if (defaultData && open) {
            methods.reset({
                name: defaultData.name,
                description: defaultData.description ?? "",
            });
        }
    }, [defaultData, open, methods]);

    async function onSubmit(data: UpdateTaskTemplateCategorySchema) {
        const toast = new ToastNotification("update-task-template-category");

        // Only send changed fields
        const updatedFields: Partial<UpdateTaskTemplateCategorySchema> = {};
        if (data.name !== undefined && data.name !== defaultData.name) {
            updatedFields.name = data.name;
        }
        if (
            data.description !== undefined &&
            data.description !== (defaultData.description ?? "")
        ) {
            updatedFields.description = data.description;
        }

        if (Object.keys(updatedFields).length === 0) {
            toast.info("No changes detected");
            return;
        }

        try {
            setIsSubmitting(true);
            toast.loading("Updating template category");

            const response = await mutateAsync({
                ...updatedFields,
                id: defaultData.id,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Template category updated successfully!");
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update template category", {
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
                        title="Edit Template Category"
                        icon={<Pencil className="size-5" />}
                        maxWidth="xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Update Category"
                        isSubmitting={isSubmitting}
                    >
                        <TaskTemplateCategoryForm />
                    </GlassDialogContent>
                </FormProvider>
            )}
        </Dialog>
    );
}
