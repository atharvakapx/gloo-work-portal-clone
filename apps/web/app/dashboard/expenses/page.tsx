"use client";

import { useUserExpenses } from "@/hooks/expenses/useUserExpenses";
import { useSession } from "@/lib/auth";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useRouter } from "next/navigation";
import { columns } from "./all/columns";

export default function ExpensesPage() {
    const { data: session } = useSession();
    const router = useRouter();

    const { data, isLoading, isError } = useUserExpenses({
        userId: session?.user.id as string,
    });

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
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Expenses</h1>
            </div>

            <div className="flex-1 overflow-auto p-8 pt-4">
                <DataTable
                    columns={columns}
                    data={data.expenses}
                    onRowClick={(data) =>
                        router.push(`/dashboard/expenses/${data.id}`)
                    }
                />
            </div>
        </>
    );
}
