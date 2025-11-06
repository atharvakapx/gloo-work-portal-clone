import { useUpdateService } from "@/hooks/services/useUpdateService";
import type { Service } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    updateServiceSchema,
    type UpdateServiceSchema,
} from "@gloo-work-portal/validators/service";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2 } from "lucide-react";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { GlassDialogContent } from "../ui/glass";
import { ServiceForm } from "./service-form";

type Props = {
    open: boolean;
    defaultData: Service;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function UpdateService({
    defaultData,
    open,
    setOpen,
    className,
    ...props
}: Props) {
    const { mutateAsync } = useUpdateService();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const methods = useForm<UpdateServiceSchema>({
        resolver: zodResolver(updateServiceSchema),
        defaultValues: {
            assignedUsers:
                defaultData?.assignedUsers?.map((user) => ({
                    userId: user.userId,
                    sHours: parseFloat(user.sHours),
                    nsHours: parseFloat(user.nsHours),
                })) ?? [],
        },
    });

    useEffect(() => {
        if (defaultData && open) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, ...rest } = defaultData;

            const cleaned = JSON.parse(JSON.stringify(rest)); // removes nulls

            methods.reset(cleaned);
        }
    }, [defaultData, open, methods]);

    async function onSubmit(data: UpdateServiceSchema) {
        const toast = new ToastNotification("update-service");

        // Normalize undefined/null to empty string for consistent comparison
        const normalize = (val: unknown) =>
            val === undefined || val === null ? "" : val;

        type UpdateKey = keyof UpdateServiceSchema;
        const updatedFields: Partial<UpdateServiceSchema> = {};

        for (const typedKey in data) {
            if (Object.prototype.hasOwnProperty.call(data, typedKey)) {
                const key = typedKey as UpdateKey;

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
            const payload: Partial<UpdateServiceSchema> & { id: string } = {
                ...updatedFields,
                id: defaultData.id,
            };

            toast.loading("Updating service");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Service updated successfully!");

            methods.reset();
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update service", {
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
                        title="Update Service"
                        icon={<Building2 className="size-5" />}
                        maxWidth="4xl"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Save Changes"
                        isSubmitting={isSubmitting}
                    >
                        <ServiceForm defaultData={defaultData} />
                    </GlassDialogContent>
                </Dialog>
            </FormProvider>
        </div>
    );
}
