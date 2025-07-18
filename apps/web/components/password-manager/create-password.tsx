"use client";

import { AUTHENTICATION_METHODS } from "@gloo-work-portal/constants/db";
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
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createPasswordSchema,
    type CreatePasswordSchema,
} from "@gloo-work-portal/validators/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import { PasswordForm } from "./password-form";

export function CreatePassword({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const methods = useForm<CreatePasswordSchema>({
        resolver: zodResolver(createPasswordSchema),
        defaultValues: {
            authenticationMethod: AUTHENTICATION_METHODS.NONE,
        },
    });

    async function onSubmit(data: CreatePasswordSchema) {
        const toast = new ToastNotification("expense-form");

        try {
            toast.loading("Saving expense...");

            // TODO: Add main logic here

            console.log("FINAL SUBMIT DATA =>", data);

            toast.success("Expense saved successfully!");
        } catch (error) {
            toast.error("Error logging in", {
                description: getErrorMessage(error),
            });
        }
    }

    console.log("FORM STATE=> ", methods.formState.errors);

    return (
        <div className={cn("flex", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" type="button">
                            <Plus /> Add Password
                        </Button>
                    </DialogTrigger>

                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Add New Password</DialogTitle>
                            </DialogHeader>

                            <PasswordForm />

                            <DialogFooter className="mt-4">
                                <DialogClose asChild>
                                    <Button variant="outline">Cancel</Button>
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
