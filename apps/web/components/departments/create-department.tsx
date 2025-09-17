"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateDepartment } from "@/hooks/departments/useCreateDepartment";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createDepartmentSchema,
    type CreateDepartmentSchema,
} from "@gloo-work-portal/validators/department";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { DepartmentForm } from "./department-form";

export function CreateDepartment({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateDepartment();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm<CreateDepartmentSchema>({
        resolver: zodResolver(createDepartmentSchema),
    });

    async function onSubmit(data: CreateDepartmentSchema) {
        const toast = new ToastNotification("create-department");

        try {
            setIsSubmitting(true);
            toast.loading("Creating department");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Department created successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create department", {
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
                        <Plus /> Add Department
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New Department"
                            icon={<Plus className="size-5" />}
                            maxWidth="4xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Create Department"
                            isSubmitting={isSubmitting}
                        >
                            <DepartmentForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
