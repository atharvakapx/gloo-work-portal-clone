"use client";

import { useDeleteTeamRuleSection } from "@/hooks/team-rules/useDeleteTeamRuleSection";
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

type DeleteSectionDialogProps = {
    open: boolean;
    onClose: () => void;
    sectionId: string;
    sectionTitle: string;
};

export function DeleteSectionDialog({
    open,
    onClose,
    sectionId,
    sectionTitle,
}: DeleteSectionDialogProps) {
    const { mutateAsync, isPending } = useDeleteTeamRuleSection();

    const handleDelete = async () => {
        const toast = new ToastNotification("delete-section");
        toast.loading("Deleting section...");

        try {
            await mutateAsync(sectionId);
            toast.success("Section deleted successfully!");
            onClose();
        } catch {
            toast.error("Failed to delete section");
        }
    };

    return (
        <AlertDialog open={open} onOpenChange={(v) => !v && onClose()}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete Section</AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to delete &quot;{sectionTitle}
                        &quot;? This action cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isPending}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleDelete}
                        disabled={isPending}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                        {isPending ? "Deleting..." : "Delete"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
