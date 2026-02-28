"use client";

import { useUpdateUser } from "@/hooks/users/userUpdateUser";
import type { User } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateUserSchema,
    type UpdateUserSchema,
} from "@gloo-work-portal/validators/user";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { GlassDialogContent } from "@/components/ui/glass";
import { UserCircle } from "lucide-react";
import { UserForm } from "./user-form";

type Props = {
    open: boolean;
    defaultData: User;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function UpdateUser({
    defaultData,
    setOpen,
    open,
    className,
    ...props
}: Props) {
    const { mutateAsync } = useUpdateUser();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [initialValues, setInitialValues] =
        useState<Partial<UpdateUserSchema> | null>(null);

    const methods = useForm<UpdateUserSchema>({
        resolver: zodResolver(updateUserSchema),
        defaultValues: {
            type: defaultData?.type,
        },
    });

    useEffect(() => {
        if (defaultData && open) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, image, ...rest } = defaultData;

            const cleaned = JSON.parse(JSON.stringify(rest)); // removes nulls

            // Populate imageId from image so change detection works when image is removed
            cleaned.imageId = image?.id ?? "";

            methods.reset(cleaned);
            setInitialValues(cleaned);
        }
    }, [defaultData, open, methods]);

    async function onSubmit(data: UpdateUserSchema) {
        const toast = new ToastNotification("update-user");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        type UpdateUserKey = keyof UpdateUserSchema;
        const updatedFields: Partial<UpdateUserSchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdateUserKey;

                // Normalize values for comparison
                const newValue = normalize(data[key]);

                // Compare against the form's initial values (which correctly map imageId)
                const oldValue = normalize(initialValues?.[key]);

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
            const payload: Partial<UpdateUserSchema> & { id: string } = {
                ...updatedFields,
                id: defaultData.id,
            };

            toast.loading("Updating user");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("User updated successfully!");

            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update user", {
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
                        title="Update User"
                        icon={<UserCircle className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Save Changes"
                        isSubmitting={isSubmitting}
                    >
                        <UserForm defaultData={defaultData} />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
