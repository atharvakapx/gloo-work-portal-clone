"use client";

import { useUpdateUser } from "@/hooks/users/userUpdateUser";
import type { User } from "@gloo-work-portal/api-types";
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
    updateUserSchema,
    type UpdateUserSchema,
} from "@gloo-work-portal/validators/user";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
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
    const closeRef = useRef<HTMLButtonElement | null>(null);

    const methods = useForm<UpdateUserSchema>({
        resolver: zodResolver(updateUserSchema),
        defaultValues: {
            type: defaultData?.type,
        },
    });

    async function onSubmit(data: UpdateUserSchema) {
        const toast = new ToastNotification("update-user");

        try {
            toast.loading("Updating user");

            const response = await mutateAsync({ ...data, id: defaultData.id });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("User updated successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to update user", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className={cn("flex w-full justify-end", className)} {...props}>
            <FormProvider {...methods}>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="p-8 sm:max-w-3xl">
                        <form onSubmit={methods.handleSubmit(onSubmit)}>
                            <DialogHeader className="mb-8">
                                <DialogTitle>Update User</DialogTitle>
                            </DialogHeader>

                            <UserForm defaultData={defaultData} />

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
