"use client";

import { useCreateUser } from "@/hooks/users/useCreateUser";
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
    createUserSchema,
    type CreateUserSchema,
} from "@gloo-work-portal/validators/user";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { UserForm } from "./user-form";

export function CreateUser({
    className,
    ...props
}: React.ComponentProps<"div">) {
    const { mutateAsync } = useCreateUser();
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm<CreateUserSchema>({
        resolver: zodResolver(createUserSchema),
    });

    async function onSubmit(data: CreateUserSchema) {
        const toast = new ToastNotification("create-user");

        try {
            toast.loading("Creating user");

            const response = await mutateAsync(data);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("User created successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to create user", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" type="button">
                            <Plus /> Add User
                        </Button>
                    </DialogTrigger>

                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Add User</DialogTitle>
                            </DialogHeader>

                            <UserForm />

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
