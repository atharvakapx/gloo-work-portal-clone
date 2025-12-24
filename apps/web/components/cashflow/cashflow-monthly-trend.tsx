"use client";

import type { CashflowMonth } from "@gloo-work-portal/api-types";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { useRouter } from "next/navigation";
import { cashflowMonthlyTrendColumns } from "./columns";

export function CashflowMonthlyTrend({ data }: { data: CashflowMonth[] }) {
    const router = useRouter();

    const handleRowClick = (row: CashflowMonth) => {
        router.push(`/dashboard/cashflow/${encodeURIComponent(row.month)}`);
    };

    return (
        <div className="overflow-x-auto">
            <DataTable
                columns={cashflowMonthlyTrendColumns}
                data={data}
                onRowClick={handleRowClick}
            />
        </div>
    );
}
