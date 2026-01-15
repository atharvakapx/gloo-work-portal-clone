"use client";

import { useDeleteExpense } from "@/hooks/expenses/useDeleteExpense";
import type { Expense } from "@gloo-work-portal/api-types";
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
import { Trash2 } from "lucide-react";

export function ExpenseDeleteButton({ expense }: { expense: Expense }) {
    const { mutateAsync, isPending } = useDeleteExpense();

    async function deleteHandler() {
        const toast = new ToastNotification("delete-expense");

        try {
            toast.loading("Deleting expense...");

            const response = await mutateAsync(expense.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Expense deleted successfully!");
        } catch (error) {
            toast.error("Failed to delete expense", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button
                    variant="destructive"
                    size="sm"
                    disabled={isPending}
                    isLoading={isPending}
                >
                    <Trash2 className="size-4" />
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete Expense</AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to delete this expense? This
                        action cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={deleteHandler}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                        Delete
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
