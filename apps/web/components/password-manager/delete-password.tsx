import { useDeletePassword } from "@/hooks/passwords/useDeletePassword";
import { useSession } from "@/lib/auth";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { useState } from "react";

type Props = {
    passwordId: string;
    onDeleteFn?: () => void;
};

export function DeletePassword({ passwordId, onDeleteFn }: Props) {
    const { data: session } = useSession();
    const { mutateAsync } = useDeletePassword();
    const [isOpen, setIsOpen] = useState(false);

    if (session?.user?.type !== USER_TYPES.ADMIN) {
        return <span></span>;
    }

    async function deletePasswordHandler() {
        const toast = new ToastNotification("delete-password");

        try {
            toast.loading("Deleting user");

            const response = await mutateAsync(passwordId);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Password deleted successfully!");
            setIsOpen(false);

            onDeleteFn?.();
        } catch (error) {
            toast.error("Failed to delete password", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
            <AlertDialogTrigger asChild>
                <Button variant="destructive" onClick={() => setIsOpen(true)}>
                    Delete
                </Button>
            </AlertDialogTrigger>

            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        Are you absolutely sure?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently
                        delete password from our servers.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={deletePasswordHandler}>
                        Continue
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
