"use client";

import { useExpenses } from "@/hooks/expenses/useExpenses";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { columns } from "./all/columns";

export default function ExpensesPage() {
    const { data, isLoading, isError } = useExpenses();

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
        <div className="flex h-full w-full flex-col gap-8 p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Expenses</h1>
            </div>

            <DataTable columns={columns} data={data.expenses} />
        </div>
    );
}
