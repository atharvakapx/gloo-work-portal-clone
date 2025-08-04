"use client";

import { useCreatePassword } from "@/hooks/passwords/useCreatePassword";
import {
    AUTHENTICATION_METHODS,
    PASSWORD_ACCESS_TYPES,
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
import { cn, ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import {
    createPasswordSchema,
    type CreatePasswordSchema,
} from "@gloo-work-portal/validators/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { PasswordForm } from "./password-form";

export function CreatePassword({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreatePassword();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm<CreatePasswordSchema>({
        resolver: zodResolver(createPasswordSchema),
        defaultValues: {
            twoFactor: AUTHENTICATION_METHODS.NONE,
            accessType: PASSWORD_ACCESS_TYPES.SHARED_TO_ALL,
        },
    });

    async function onSubmit(data: CreatePasswordSchema) {
        const toast = new ToastNotification("create-password");

        try {
            toast.loading("Saving password");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Password saved successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to save password", {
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
