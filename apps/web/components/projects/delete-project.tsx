import { useDeleteProject } from "@/hooks/projects/useDeleteProject";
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
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Trash2 } from "lucide-react";
import { useState } from "react";

export function DeleteProject({ id }: { id: string }) {
    const [open, setOpen] = useState(false);

    const { mutateAsync } = useDeleteProject();

    async function deleteProjectHandler() {
        const toast = new ToastNotification("delete-project");

        try {
            toast.loading("Deleting project");

            const response = await mutateAsync(id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Project deleted successfully!");
            setOpen(false);
        } catch (error) {
            toast.error("Failed to delete project", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <>
            <button
                type="button"
                className="hover:bg-card text-muted-foreground hover:text-foreground rounded-full p-1.5 transition-colors duration-200"
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setOpen(true);
                }}
                aria-label="Delete project"
            >
                <Trash2 className="h-4 w-4" />
            </button>

            <div onClick={(e) => e.stopPropagation()}>
                <AlertDialog open={open} onOpenChange={setOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Are you absolutely sure?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will
                                permanently delete project from our servers.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>

                            <AlertDialogAction onClick={deleteProjectHandler}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </>
    );
}
