"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreatePasswordCategory } from "@/hooks/password-categories/useCreatePasswordCategory";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createPasswordCategorySchema,
    type CreatePasswordCategorySchema,
} from "@gloo-work-portal/validators/password-category";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { PasswordCategoryForm } from "./password-category-form";

export function CreatePasswordCategory({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreatePasswordCategory();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm<CreatePasswordCategorySchema>({
        resolver: zodResolver(createPasswordCategorySchema),
    });

    async function onSubmit(data: CreatePasswordCategorySchema) {
        const toast = new ToastNotification("create-password-category");

        try {
            setIsSubmitting(true);
            toast.loading("Creating password category");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Password category created successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create password category", {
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
                        <Plus className="mr-2 size-4" /> Add Password Category
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New Password Category"
                            icon={<Plus className="size-5" />}
                            maxWidth="xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Create Category"
                            isSubmitting={isSubmitting}
                        >
                            <PasswordCategoryForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
