import { useDeleteLead } from "@/hooks/leads/useDeleteLead";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Trash2 } from "lucide-react";
import { useState } from "react";

type Props = { id: string } & React.ComponentProps<"button">;

export function DeleteLead({ id, ...props }: Props) {
    const [open, setOpen] = useState(false);

    const { mutateAsync } = useDeleteLead();

    async function deleteLeadHandler() {
        const toast = new ToastNotification("delete-lead");

        try {
            toast.loading("Deleting lead");

            const response = await mutateAsync(id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Lead deleted successfully!");
            setOpen(false);
        } catch (error) {
            toast.error("Failed to delete lead", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <>
            <Button
                {...props}
                size="icon"
                variant="ghost"
                className="text-muted-foreground hover:bg-muted hover:text-foreground h-8 w-8 flex-shrink-0 p-2"
                onClick={() => setOpen(true)}
            >
                <Trash2 className="h-4 w-4" />
            </Button>

            <div>
                <AlertDialog open={open} onOpenChange={setOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Are you absolutely sure?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will
                                permanently delete lead from our servers.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>

                            <AlertDialogAction onClick={deleteLeadHandler}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </>
    );
}
