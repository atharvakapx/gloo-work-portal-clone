"use client";

import { useDeleteAnnouncement } from "@/hooks/announcements/useDeleteAnnouncement";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";

type DeleteAnnouncementDialogProps = {
    open: boolean;
    onClose: () => void;
    announcementId: string;
    announcementTitle: string;
};

export function DeleteAnnouncementDialog({
    open,
    onClose,
    announcementId,
    announcementTitle,
}: DeleteAnnouncementDialogProps) {
    const { mutateAsync, isPending } = useDeleteAnnouncement();

    async function handleDelete() {
        const toast = new ToastNotification("delete-announcement");

        try {
            toast.loading("Deleting announcement...");
            await mutateAsync(announcementId);
            toast.success("Announcement deleted!");
            onClose();
        } catch (error) {
            toast.error("Failed to delete announcement", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Delete announcement</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete &quot;
                        {announcementTitle}&quot;? This will hide it from all
                        users. Acknowledgement records are preserved for audit.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline" disabled={isPending}>
                            Cancel
                        </Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={isPending}
                    >
                        {isPending ? "Deleting..." : "Delete"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
