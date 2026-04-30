import { useMarkExpenseAsPaid } from "@/hooks/expenses/useMarkExpenseAsPaid";
import type { Expense } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";

export function ExpensePaidButton({ expense }: { expense: Expense }) {
    const isPaid = expense.isPaid;
    const { mutateAsync, isPending } = useMarkExpenseAsPaid();

    async function markAsPaidHandler() {
        const toast = new ToastNotification("update-expense");

        if (isPaid) {
            toast.info("Expense already marked as paid.");
            return;
        }

        try {
            toast.loading("Marking expense as paid");

            const response = await mutateAsync(expense.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Expense marked as paid successfully!");
        } catch (error) {
            toast.error("Failed to mark expense as paid", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div>
            <Button
                onClick={markAsPaidHandler}
                variant={isPaid ? "secondary" : "default"}
                disabled={isPaid || isPending}
                size={"sm"}
                isLoading={isPending}
                className={
                    isPaid
                        ? "bg-green-600 text-white hover:bg-green-600 disabled:opacity-100"
                        : undefined
                }
            >
                {isPaid ? "Paid" : "Mark as Paid"}
            </Button>
        </div>
    );
}
