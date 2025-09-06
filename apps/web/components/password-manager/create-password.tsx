"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useCreatePassword } from "@/hooks/passwords/useCreatePassword";
import {
    AUTHENTICATION_METHODS,
    PASSWORD_ACCESS_TYPES,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createPasswordSchema,
    type CreatePasswordSchema,
} from "@gloo-work-portal/validators/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Shield } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { PasswordForm } from "./password-form";

export function CreatePassword({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreatePassword();
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm<CreatePasswordSchema>({
        resolver: zodResolver(createPasswordSchema),
        defaultValues: {
            twoFactor: AUTHENTICATION_METHODS.NONE,
            accessType: PASSWORD_ACCESS_TYPES.SHARED_TO_ALL,
            isPasswordRequired: true,
        },
    });

    async function onSubmit(data: CreatePasswordSchema) {
        const toast = new ToastNotification("create-password");

        try {
            setIsSubmitting(true);
            toast.loading("Saving password");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Password saved successfully!");
            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to save password", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={cn("flex", className)} {...props}>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button variant="outline" type="button">
                        <Plus className="mr-2 size-4" /> Add Password
                    </Button>
                </DialogTrigger>

                {open && (
                    <FormProvider {...methods}>
                        <GlassDialogContent
                            title="Add New Password"
                            icon={<Shield className="size-5" />}
                            maxWidth="4xl"
                            onCancel={() => setOpen(false)}
                            onSubmit={methods.handleSubmit(onSubmit)}
                            submitText="Save Password"
                            isSubmitting={isSubmitting}
                        >
                            <PasswordForm />
                        </GlassDialogContent>
                    </FormProvider>
                )}
            </Dialog>
        </div>
    );
}
