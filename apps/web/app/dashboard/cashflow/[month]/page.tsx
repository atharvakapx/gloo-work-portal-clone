"use client";

import { CashflowMonthDetails } from "@/components/cashflow/cashflow-month-details";
import { useCashflowMonthDetails } from "@/hooks/cashflow/useCashflowMonthDetails";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FaArrowLeftLong } from "react-icons/fa6";

export default function CashflowMonthDetailsPage() {
    const params = useParams();
    const month = params.month as string;
    const { data, isLoading, isError } = useCashflowMonthDetails(month);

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
                <div>
                    <Button asChild variant="ghost">
                        <Link href="/dashboard/cashflow">
                            <FaArrowLeftLong className="h-4 w-4" />
                            Back
                        </Link>
                    </Button>
                </div>

                <CashflowMonthDetails data={data} />
            </div>
        </div>
    );
}
