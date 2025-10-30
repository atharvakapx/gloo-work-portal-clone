"use client";

import type { CashflowMonth } from "@gloo-work-portal/api-types";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { cashflowMonthlyTrendColumns } from "./columns";

export function CashflowMonthlyTrend({ data }: { data: CashflowMonth[] }) {
    return (
        <div className="overflow-x-auto">
            <DataTable columns={cashflowMonthlyTrendColumns} data={data} />
        </div>
    );
}
