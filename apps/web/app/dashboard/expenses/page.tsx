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
        <div className="flex h-full w-full flex-col gap-8 p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Expenses</h1>
            </div>

            <DataTable
                columns={columns}
                data={data.expenses}
                onRowClick={(data) =>
                    router.push(`/dashboard/expenses/${data.id}`)
                }
            />
        </div>
    );
}
