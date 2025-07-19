"use client";

import { ExpenseDetails } from "@/components/submit-expenses/expense-details";
import { useExpense } from "@/hooks/expenses/useExpense";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useParams } from "next/navigation";

export default function ExpenseDetailsPage() {
    const params = useParams();
    const expenseId = params.expenseId as string;
    const { data, isLoading, isError } = useExpense(expenseId);

    if (isLoading) {
        return <PageLoading />;
    }
    if (isError) {
        return <PageError />;
    }
    if (!data) {
        return null;
    }

    return (
        <div className="flex max-h-full w-full justify-center overflow-auto">
            <ExpenseDetails data={data} />
        </div>
    );
}
