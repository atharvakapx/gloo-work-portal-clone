"use client";

import { useCreateClient } from "@/hooks/clients/useCreateClient";
import { CLIENT_TYPES } from "@gloo-work-portal/constants/db";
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
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createClientSchema,
    type CreateClientSchema,
} from "@gloo-work-portal/validators/client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ClientForm } from "./client-form";

export function CreateClient({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateClient();
    const closeRef = useRef<HTMLButtonElement | null>(null);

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
            toast.loading("Creating client");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Client created successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to create client", {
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
                            <Plus /> Add Client
                        </Button>
                    </DialogTrigger>

                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Add Client</DialogTitle>
                            </DialogHeader>

                            <ClientForm />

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
