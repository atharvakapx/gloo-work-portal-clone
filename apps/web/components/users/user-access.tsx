import { useUpdateUserAccess } from "@/hooks/users/useUpdateUserAccess";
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
import type { CreateAppAccessSchema } from "@gloo-work-portal/validators/app-access";
import { createAppAccessSchema } from "@gloo-work-portal/validators/app-access";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { AccessForm } from "./access-form";

type Props = {
    open: boolean;
    defaultData: User;
    setOpen: (open: boolean) => void;
} & React.ComponentProps<"div">;

export function UserAccess({
    defaultData,
    setOpen,
    open,
    className,
    ...props
}: Props) {
    const closeRef = useRef<HTMLButtonElement | null>(null);
    const { mutateAsync } = useUpdateUserAccess();

    const methods = useForm<CreateAppAccessSchema>({
        resolver: zodResolver(createAppAccessSchema),
        defaultValues: {
            items: defaultData?.appAccesses?.map((access) => ({
                app: access.app,
                role: access.accessType,
                access: true,
            })),
        },
    });

    // inside UserAccess component
    useEffect(() => {
        if (defaultData?.appAccesses) {
            methods.reset({
                items: defaultData.appAccesses.map((access) => ({
                    app: access.app,
                    role: access.accessType,
                    access: true,
                })),
            });
        }
    }, [defaultData, open]); // eslint-disable-line

    async function onSubmit(data: CreateAppAccessSchema) {
        const toast = new ToastNotification("update-app-access");

        try {
            toast.loading("Updating user");

            const response = await mutateAsync({
                ...data,
                userId: defaultData.id,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("User access updated successfully!");

            methods.reset();
            closeRef.current?.click();
        } catch (error) {
            toast.error("Failed to update user access", {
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
                                <DialogTitle>Manage Access</DialogTitle>
                            </DialogHeader>

                            <AccessForm defaultData={defaultData} />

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
