"use client";

import { useCreateLead } from "@/hooks/leads/useCreateLead";
import {
    LEAD_PRIORITY,
    LEAD_STATUS,
    LEAD_TYPE,
} from "@gloo-work-portal/constants/db";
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
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createLeadSchema,
    type CreateLeadSchema,
} from "@gloo-work-portal/validators/lead";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { LeadForm } from "./lead-form";

export function CreateLead({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateLead();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm({
        resolver: zodResolver(createLeadSchema),
        defaultValues: {
            status: LEAD_STATUS.NEW,
            priority: LEAD_PRIORITY.LOW,
            type: LEAD_TYPE.PITCH,
            confidence: 50,
        },
    });

    console.log(methods.formState.errors);

    async function onSubmit(data: CreateLeadSchema) {
        const toast = new ToastNotification("create-lead");

        try {
            toast.loading("Creating lead");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Lead saved successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to create lead", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className={cn("flex", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" type="button">
                            <Plus /> Add Lead
                        </Button>
                    </DialogTrigger>

                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Add New Lead</DialogTitle>
                            </DialogHeader>

                            <LeadForm />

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
