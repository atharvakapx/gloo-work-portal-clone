"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateUser } from "@/hooks/users/useCreateUser";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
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
import { TimeEntryForm } from "./time-entry-form";

type Props = {
    open: boolean;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function CreateTimeEntry({ setOpen, open, className, ...props }: Props) {
    const { mutateAsync } = useCreateUser();
    const [isSubmitting, setIsSubmitting] = useState(false);

    console.log({ open });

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
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <GlassDialogContent
                        title="Add Entry"
                        icon={<Plus className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Create Entry"
                        isSubmitting={isSubmitting}
                    >
                        <TimeEntryForm />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
