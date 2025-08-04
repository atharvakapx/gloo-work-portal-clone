"use client";

import { useUpdatePassword } from "@/hooks/passwords/useUpdatePassword";
import type { Password } from "@gloo-work-portal/api-types";
import { AUTHENTICATION_METHODS } from "@gloo-work-portal/constants/db";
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
import { useEffect, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { PasswordForm } from "./password-form";

type Props = {
    open: boolean;
    defaultData: Password & { decryptedPassword: string };
    setOpen: (open: boolean) => void;
    onUpdate?: () => void;
} & React.ComponentProps<"div">;

export function UpdatePassword({
    className,
    defaultData,
    open,
    setOpen,
    onUpdate,
    ...props
}: Props) {
    const { mutateAsync } = useUpdatePassword();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm<UpdatePasswordSchema>({
        resolver: zodResolver(updatePasswordSchema),
    });

    useEffect(() => {
        if (defaultData) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, decryptedPassword, twoFactor, ...rest } = defaultData;

            const cleanedRest = JSON.parse(JSON.stringify(rest));

            const formValues: UpdatePasswordSchema = {
                ...cleanedRest,
                password: decryptedPassword, // Map decryptedPassword to the 'password' field
                twoFactor:
                    twoFactor === null
                        ? AUTHENTICATION_METHODS.NONE
                        : twoFactor,
                twoFactorDetails: cleanedRest.twoFactorDetails || "",
            };

            methods.reset(formValues);
        }
    }, [defaultData, open]); // eslint-disable-line

    async function onSubmit(data: UpdatePasswordSchema) {
        const toast = new ToastNotification("update-password");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        type UpdatePasswordKey = keyof UpdatePasswordSchema;
        const updatedFields: Partial<UpdatePasswordSchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdatePasswordKey;

                // Normalize values for comparison
                const newValue = normalize(data[key]);

                // Access defaultData with the specific key
                const oldValue =
                    key === "password"
                        ? normalize(defaultData.decryptedPassword)
                        : normalize(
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
            closeRef.current?.click();
            onUpdate?.();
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
            onUpdate?.();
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
