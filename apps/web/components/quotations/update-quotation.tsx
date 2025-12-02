"use client";

import { useUpdateQuotation } from "@/hooks/quotations/useUpdateQuotation";
import type { Quotation } from "@gloo-work-portal/api-types";
import { QUOTATION_STATUS } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Dialog, DialogTrigger } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    updateQuotationSchema,
    type UpdateQuotationSchema,
} from "@gloo-work-portal/validators/quotation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { GlassDialogContent, GlassSelectField } from "../ui/glass";

type Props = {
    quotation: Quotation;
};

export function UpdateQuotation({ quotation }: Props) {
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { mutateAsync } = useUpdateQuotation();

    const methods = useForm<UpdateQuotationSchema>({
        resolver: zodResolver(updateQuotationSchema),
        defaultValues: {
            status: quotation.status,
        },
    });

    const statusOptions = useMemo(
        () =>
            Object.values(QUOTATION_STATUS).map((status) => ({
                label: Capitalize(status.replace("_", " ")),
                value: status,
            })),
        []
    );

    useEffect(() => {
        if (open) {
            methods.reset({ status: quotation.status });
        }
    }, [open, quotation.status, methods]);

    const onSubmit = async (values: UpdateQuotationSchema) => {
        const toast = new ToastNotification("update-quotation");

        if (!values.status || values.status === quotation.status) {
            toast.info("No changes detected.");
            return;
        }

        try {
            setIsSubmitting(true);
            toast.loading("Updating quotation");

            const response = await mutateAsync({
                id: quotation.id,
                status: values.status,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Quotation updated successfully!");
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update quotation", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <FormProvider {...methods}>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button variant="ghost" size="sm">
                        <Edit className="mr-2 size-4" />
                        Edit
                    </Button>
                </DialogTrigger>
                {open && (
                    <GlassDialogContent
                        title="Update Quotation"
                        icon={<Edit className="size-5" />}
                        maxWidth="sm"
                        onCancel={() => setOpen(false)}
                        onSubmit={methods.handleSubmit(onSubmit)}
                        submitText="Save Changes"
                        isSubmitting={isSubmitting}
                    >
                        <div className="grid gap-4">
                            <GlassSelectField
                                name="status"
                                label="Status"
                                control={methods.control}
                                options={statusOptions}
                                placeholder="Select status"
                                required
                                className="w-full"
                                error={methods.formState.errors.status?.message}
                            />
                        </div>
                    </GlassDialogContent>
                )}
            </Dialog>
        </FormProvider>
    );
}
