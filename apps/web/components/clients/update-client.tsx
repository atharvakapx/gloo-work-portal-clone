"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useUpdateClient } from "@/hooks/clients/useUpdateClient";
import type { Client } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateClientSchema,
    type UpdateClientSchema,
} from "@gloo-work-portal/validators/client";
import { zodResolver } from "@hookform/resolvers/zod";
import { User } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ClientForm } from "./client-form";

type Props = {
    open: boolean;
    defaultData: Client;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function UpdateClient({
    defaultData,
    setOpen,
    open,
    className,
    ...props
}: Props) {
    const { mutateAsync } = useUpdateClient();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm({
        resolver: zodResolver(updateClientSchema),
        defaultValues: {
            additionalLinks: defaultData?.additionalLinks ?? [],
            clientContacts:
                defaultData?.clientContacts?.map((contact) => ({
                    name: contact.name,
                    email: contact.email ?? "",
                    isPrimary: contact.isPrimary,
                })) ?? [],
        },
    });

    useEffect(() => {
        if (defaultData && open) {
            methods.reset({
                organizationName: defaultData.organizationName ?? "",
                type: defaultData.type,
                description: defaultData.description ?? "",
                isActive: defaultData.isActive,
                address: defaultData.address ?? "",
                phone: defaultData.phone ?? "",
                website: defaultData.website ?? "",
                notes: defaultData.notes ?? "",
                additionalLinks: defaultData.additionalLinks ?? [],
                clientContacts:
                    defaultData.clientContacts?.map((contact) => ({
                        name: contact.name,
                        email: contact.email ?? "",
                        isPrimary: contact.isPrimary,
                    })) ?? [],
            });
        }
    }, [defaultData, open, methods]);

    async function onSubmit(data: UpdateClientSchema) {
        const toast = new ToastNotification("update-client");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        type UpdateClientKey = keyof UpdateClientSchema;
        const updatedFields: Partial<UpdateClientSchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdateClientKey;

                // Normalize values for comparison
                const newValue = normalize(data[key]);

                // Access defaultData with the specific key
                const oldValue = normalize(
                    defaultData[key as keyof typeof defaultData]
                );

                // If the values are different, add it to the updatedFields object
                if (newValue !== oldValue) {
                    // Create a temporary object with the correct key-value pair
                    const update = { [key]: data[key] };
                    // Use Object.assign to merge the new key-value pair.
                    // This is safer than direct assignment with dynamic keys.
                    Object.assign(updatedFields, update);
                }
            }
        }

        // If nothing changed, notify and exit
        if (Object.keys(updatedFields).length === 0) {
            toast.info("No changes detected.");
            return;
        }

        try {
            setIsSubmitting(true);
            const payload: Partial<UpdateClientSchema> & { id: string } = {
                ...updatedFields,
                id: defaultData.id,
            };

            toast.loading("Updating client");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Client updated successfully!");

            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update client", {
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
                        title="Update Client"
                        icon={<User className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Save Changes"
                        isSubmitting={isSubmitting}
                    >
                        <ClientForm defaultData={defaultData} />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
