"use client";

import { useCreateUser } from "@/hooks/users/useCreateUser";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createUserSchema,
    type CreateUserSchema,
} from "@gloo-work-portal/validators/user";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { GlassDialogContent } from "@/components/ui/glass";
import { UserForm } from "./user-form";

export function CreateUser({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateUser();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm<CreateUserSchema>({
        resolver: zodResolver(createUserSchema),
    });

    async function onSubmit(data: CreateUserSchema) {
        const toast = new ToastNotification("create-user");

        try {
            setIsSubmitting(true);
            toast.loading("Creating user");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("User created successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create user", {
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
                        <Plus className="mr-2 size-4" /> Add User
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New User"
                            icon={<Plus className="size-5" />}
                            maxWidth="4xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Create User"
                            isSubmitting={isSubmitting}
                        >
                            <UserForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
