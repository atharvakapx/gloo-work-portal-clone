"use client";

import { useUpdatePassword } from "@/hooks/passwords/useUpdatePassword";
import type { Password } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updatePasswordSchema,
    type UpdatePasswordSchema,
} from "@gloo-work-portal/validators/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { PasswordForm } from "./password-form";

type Props = {
    open: boolean;
    defaultData: Password & { decryptedPassword: string };
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function UpdatePassword({
    className,
    defaultData,
    open,
    setOpen,
    ...props
}: Props) {
    const { mutateAsync } = useUpdatePassword();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm<UpdatePasswordSchema>({
        resolver: zodResolver(updatePasswordSchema),
    });

    async function onSubmit(data: UpdatePasswordSchema) {
        const toast = new ToastNotification("update-password");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        // Build the changed fields only
        const updatedFields: Partial<UpdatePasswordSchema> = {};

        for (const key in data) {
            const typedKey = key as keyof UpdatePasswordSchema;
            const newValue = normalize(data[typedKey]);

            // Special handling for password: compare with decrypted password
            const oldValue =
                typedKey === "password"
                    ? normalize(defaultData.decryptedPassword)
                    : normalize(defaultData[typedKey]);

            if (newValue !== oldValue) {
                updatedFields[typedKey] = data[typedKey];
            }
        }

        // If nothing changed, notify and exit
        if (Object.keys(updatedFields).length === 0) {
            toast.info("No changes detected.");
            return;
        }

        try {
            const payload: Partial<UpdatePasswordSchema> & { id: string } = {
                ...updatedFields,
                id: defaultData.id,
            };

            toast.loading("Updating password");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Password updated successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to update password", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className={cn("absolute flex", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Edit Password</DialogTitle>
                            </DialogHeader>

                            <PasswordForm defaultData={defaultData} />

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
