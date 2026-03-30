"use client";

import { GlassDialogContent } from "@/components/ui/glass";
import { useUpdatePassword } from "@/hooks/passwords/useUpdatePassword";
import type { Password } from "@gloo-work-portal/api-types";
import { AUTHENTICATION_METHODS } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogClose } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updatePasswordSchema,
    type UpdatePasswordSchema,
} from "@gloo-work-portal/validators/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { DeletePassword } from "./delete-password";
import { PasswordForm } from "./password-form";

type Props = {
    open: boolean;
    defaultData: Password & { decryptedPassword?: string | null };
    setOpen: (open: boolean) => void;
    onUpdate?: () => void;
    onDelete?: () => void;
    canDelete: boolean;
} & React.ComponentProps<"div">;

export function UpdatePassword({
    className,
    defaultData,
    open,
    setOpen,
    onUpdate,
    canDelete,
    onDelete,
    ...props
}: Props) {
    const { mutateAsync } = useUpdatePassword();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm<UpdatePasswordSchema>({
        resolver: zodResolver(updatePasswordSchema),
    });

    useEffect(() => {
        if (defaultData && open) {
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
                additionalNote: cleanedRest.additionalNote || "",
            };

            methods.reset(formValues);
        }
    }, [defaultData, open, methods]);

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
            setOpen(false);
            onUpdate?.();
            return;
        }

        try {
            setIsSubmitting(true);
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
            setOpen(false);
            onUpdate?.();
        } catch (error) {
            toast.error("Failed to update password", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    const footer = (
        <div className="flex w-full items-center justify-between gap-3">
            <DeletePassword
                passwordId={defaultData.id}
                onDeleteFn={() => {
                    setOpen(false);
                    onDelete?.();
                }}
            />

            <div className="flex items-center gap-3">
                <DialogClose asChild>
                    <Button
                        variant="outline"
                        className="bg-card/30 hover:bg-card/50"
                        onClick={() => setOpen(false)}
                    >
                        Cancel
                    </Button>
                </DialogClose>

                <Button
                    onClick={methods.handleSubmit(onSubmit)}
                    disabled={isSubmitting}
                    className="bg-primary hover:bg-primary/90 shadow-lg"
                >
                    {isSubmitting ? "Saving..." : "Save Changes"}
                </Button>
            </div>
        </div>
    );

    return (
        <div className={cn("absolute flex", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <GlassDialogContent
                        title="Edit Password"
                        icon={<Shield className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Save Changes"
                        isSubmitting={isSubmitting}
                        footer={canDelete ? footer : undefined}
                    >
                        <PasswordForm defaultData={defaultData} />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
