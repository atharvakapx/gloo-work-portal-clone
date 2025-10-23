"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreateClient } from "@/hooks/clients/useCreateClient";
import { CLIENT_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createClientSchema,
    type CreateClientSchema,
} from "@gloo-work-portal/validators/client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ClientForm } from "./client-form";

export function CreateClient({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateClient();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm({
        resolver: zodResolver(createClientSchema),
        defaultValues: {
            isActive: true,
            type: CLIENT_TYPES.PROJECT,
        },
    });

    async function onSubmit(data: CreateClientSchema) {
        const toast = new ToastNotification("create-client");

        try {
            setIsSubmitting(true);
            toast.loading("Creating client");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Client created successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to create client", {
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
                        <Plus className="mr-2 size-4" /> Add Client
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New Client"
                            icon={<Plus className="size-5" />}
                            maxWidth="4xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Create Client"
                            isSubmitting={isSubmitting}
                        >
                            <ClientForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
