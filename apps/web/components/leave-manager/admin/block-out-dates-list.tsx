"use client";

import {
    useBlockOutDates,
    useCreateBlockOutDate,
    useDeleteBlockOutDate,
    useUpdateBlockOutDate,
} from "@/hooks/leaves";
import type { BlockOutDate } from "@gloo-work-portal/api-types";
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
import {
    Card,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { DatePicker } from "@gloo-work-portal/ui/components/date-picker";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { Input } from "@gloo-work-portal/ui/components/input";
import { Label } from "@gloo-work-portal/ui/components/label";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { toUTCDateOnlyISOString } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { IconEdit, IconPlus, IconTrash } from "@tabler/icons-react";
import { format } from "date-fns";
import { useEffect, useState } from "react";

type BlockOutFormData = {
    startDate: string;
    endDate: string;
    reason: string;
    appliesToAll: boolean;
};

function BlockOutFormDialog({
    open,
    onClose,
    onSubmit,
    initialData,
    isLoading,
}: {
    open: boolean;
    onClose: () => void;
    onSubmit: (data: BlockOutFormData) => void;
    initialData?: Partial<BlockOutFormData>;
    isLoading: boolean;
}) {
    const [startDate, setStartDate] = useState(initialData?.startDate ?? "");
    const [endDate, setEndDate] = useState(initialData?.endDate ?? "");
    const [reason, setReason] = useState(initialData?.reason ?? "");
    const [error, setError] = useState("");

    useEffect(() => {
        setStartDate(initialData?.startDate ?? "");
        setEndDate(initialData?.endDate ?? "");
        setReason(initialData?.reason ?? "");
        setError("");
    }, [initialData]);

    function handleSubmit() {
        if (new Date(endDate) < new Date(startDate)) {
            setError("End date must be on or after start date");
            return;
        }
        setError("");
        onSubmit({ startDate, endDate, reason, appliesToAll: true });
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {initialData
                            ? "Edit Block Out Date"
                            : "Add Block Out Date"}
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Start Date</Label>
                            <DatePicker
                                selected={
                                    startDate ? new Date(startDate) : undefined
                                }
                                onSelect={(d) => {
                                    setStartDate(
                                        d ? toUTCDateOnlyISOString(d) : ""
                                    );
                                }}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>End Date</Label>
                            <DatePicker
                                selected={
                                    endDate ? new Date(endDate) : undefined
                                }
                                onSelect={(d) => {
                                    setEndDate(
                                        d ? toUTCDateOnlyISOString(d) : ""
                                    );
                                }}
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="reason">Reason</Label>
                        <Input
                            id="reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g., Company event, Year-end shutdown"
                        />
                    </div>
                    {error && <p className="text-sm text-red-500">{error}</p>}
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        isLoading={isLoading}
                        disabled={!startDate || !endDate || !reason}
                    >
                        {initialData ? "Update" : "Add"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function BlockOutDatesList() {
    const [showAddDialog, setShowAddDialog] = useState(false);
    const [editingBlockOut, setEditingBlockOut] = useState<BlockOutDate | null>(
        null
    );
    const [deletingBlockOut, setDeletingBlockOut] =
        useState<BlockOutDate | null>(null);

    const { data, isLoading, isError } = useBlockOutDates();
    const { mutateAsync: createBlockOut, isPending: isCreating } =
        useCreateBlockOutDate();
    const { mutateAsync: updateBlockOut, isPending: isUpdating } =
        useUpdateBlockOutDate();
    const { mutateAsync: deleteBlockOut } = useDeleteBlockOutDate();

    async function handleCreate(formData: BlockOutFormData) {
        const toast = new ToastNotification("create-blockout");

        try {
            toast.loading("Creating block out date");
            const response = await createBlockOut(formData);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Block out date created!");
            setShowAddDialog(false);
        } catch (error) {
            toast.error("Failed to create block out date", {
                description: getErrorMessage(error),
            });
        }
    }

    async function handleUpdate(formData: BlockOutFormData) {
        if (!editingBlockOut) return;

        const toast = new ToastNotification("update-blockout");

        try {
            toast.loading("Updating block out date");
            const response = await updateBlockOut({
                id: editingBlockOut.id,
                ...formData,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Block out date updated!");
            setEditingBlockOut(null);
        } catch (error) {
            toast.error("Failed to update block out date", {
                description: getErrorMessage(error),
            });
        }
    }

    async function handleDelete() {
        if (!deletingBlockOut) return;

        const toast = new ToastNotification("delete-blockout");

        try {
            toast.loading("Deleting block out date");
            const response = await deleteBlockOut(deletingBlockOut.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Block out date deleted!");
            setDeletingBlockOut(null);
        } catch (error) {
            toast.error("Failed to delete block out date", {
                description: getErrorMessage(error),
            });
        }
    }

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <Button onClick={() => setShowAddDialog(true)}>
                    <IconPlus className="mr-2 h-4 w-4" />
                    Add Block Out Date
                </Button>
            </div>

            {data?.blockOutDates.length === 0 ? (
                <div className="py-12 text-center">
                    <p className="text-muted-foreground">
                        No block out dates found.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {data?.blockOutDates.map((blockOut) => (
                        <Card key={blockOut.id}>
                            <CardHeader className="flex-row items-center justify-between">
                                <div>
                                    <CardTitle className="text-lg">
                                        {blockOut.reason}
                                    </CardTitle>
                                    <CardDescription>
                                        {format(
                                            new Date(blockOut.startDate),
                                            "MMM d, yyyy"
                                        )}
                                        {blockOut.startDate !==
                                            blockOut.endDate &&
                                            ` - ${format(new Date(blockOut.endDate), "MMM d, yyyy")}`}
                                    </CardDescription>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            setEditingBlockOut(blockOut)
                                        }
                                    >
                                        <IconEdit className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            setDeletingBlockOut(blockOut)
                                        }
                                    >
                                        <IconTrash className="h-4 w-4" />
                                    </Button>
                                </div>
                            </CardHeader>
                        </Card>
                    ))}
                </div>
            )}

            <BlockOutFormDialog
                open={showAddDialog}
                onClose={() => setShowAddDialog(false)}
                onSubmit={handleCreate}
                isLoading={isCreating}
            />

            {editingBlockOut && (
                <BlockOutFormDialog
                    key={editingBlockOut.id}
                    open={!!editingBlockOut}
                    onClose={() => setEditingBlockOut(null)}
                    onSubmit={handleUpdate}
                    initialData={{
                        startDate: editingBlockOut.startDate,
                        endDate: editingBlockOut.endDate,
                        reason: editingBlockOut.reason,
                    }}
                    isLoading={isUpdating}
                />
            )}

            <AlertDialog
                open={!!deletingBlockOut}
                onOpenChange={() => setDeletingBlockOut(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete Block Out Date
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this block out date?
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete}>
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
