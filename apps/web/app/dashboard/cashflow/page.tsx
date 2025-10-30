"use client";

import { CashflowCurrentMonth } from "@/components/cashflow/cashflow-current-month";
import { CashflowMonthlyTrend } from "@/components/cashflow/cashflow-monthly-trend";
import { CashflowSummary } from "@/components/cashflow/cashflow-summary";
import { useCashflowStats } from "@/hooks/cashflow/useCashflowStats";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";

export default function CashflowPage() {
    const { data, isLoading, isError } = useCashflowStats();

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
        <div className="w-full p-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-8">
                <CashflowSummary data={data?.summary} />

                <CashflowCurrentMonth data={data?.currentMonth} />

                <CashflowMonthlyTrend data={data?.monthlyTrend} />
            </div>
        </div>
    );
}
