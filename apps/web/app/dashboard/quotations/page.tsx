"use client";

import { PaginationControls } from "@/components/ui/PaginationControls";
import { useQuotations } from "@/hooks/quotations/useQuotations";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useRouter, useSearchParams } from "next/navigation";
import { columns } from "./columns";

export default function QuotationsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const page = searchParams.get("page") as string;
    const limit = (searchParams.get("limit") as string) ?? undefined;

    const { data, isLoading, isError } = useQuotations({
        limit,
        page,
    });

    if (isError) {
        return <PageError />;
    }

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 w-full shrink-0 justify-between border-b">
                <div className="flex w-full justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Quotations</h1>
                </div>
            </div>

            {isLoading ? (
                <PageLoading />
            ) : (
                <div className="flex h-full w-full flex-1 flex-col justify-between overflow-auto p-8 pt-4">
                    <DataTable
                        columns={columns}
                        data={data?.quotations ?? []}
                        onRowClick={(q) =>
                            router.push(`/dashboard/quotations/${q.id}`)
                        }
                    />

                    {data && <PaginationControls data={data} limit={limit} />}
                </div>
            )}
        </>
    );
}
