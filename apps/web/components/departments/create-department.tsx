"use client";

import { useCreateDepartment } from "@/hooks/departments/useCreateDepartment";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createDepartmentSchema,
    type CreateDepartmentSchema,
} from "@gloo-work-portal/validators/department";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { DepartmentForm } from "./department-form";

export function CreateDepartment({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateDepartment();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm<CreateDepartmentSchema>({
        resolver: zodResolver(createDepartmentSchema),
    });

    async function onSubmit(data: CreateDepartmentSchema) {
        const toast = new ToastNotification("create-department");

        try {
            toast.loading("Creating department");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Department created successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to create department", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" type="button">
                            <Plus /> Add Department
                        </Button>
                    </DialogTrigger>

                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Add Department</DialogTitle>
                            </DialogHeader>

                            <DepartmentForm />

                            <DialogFooter className="mt-4">
                                <DialogClose asChild>
                                    <Button ref={closeRef} variant="outline">
                                        Cancel
                                    </Button>
                                </DialogClose>

                                <Button type="submit">Save changes</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
