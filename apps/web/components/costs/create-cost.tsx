"use client";

import { useCreateCost } from "@/hooks/costs/useCreateCost";
import { COST_TYPES, RENEWAL_TYPES } from "@gloo-work-portal/constants/db";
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
    createCostSchema,
    type CreateCostSchema,
} from "@gloo-work-portal/validators/cost";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { CostForm } from "./cost-form";

export function CreateCost({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateCost();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm<CreateCostSchema>({
        resolver: zodResolver(createCostSchema),
        defaultValues: {
            isTotal: true,
            renewalType: RENEWAL_TYPES.MONTHLY,
            type: COST_TYPES.FIXED,
        },
    });

    async function onSubmit(data: CreateCostSchema) {
        const toast = new ToastNotification("create-cost");

        try {
            toast.loading("creating cost");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Cost created successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to create cost", {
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
                            <Plus /> Add Cost
                        </Button>
                    </DialogTrigger>

                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Add New Cost</DialogTitle>
                            </DialogHeader>

                            <CostForm />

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
