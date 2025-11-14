"use client";

import { PaginationControls } from "@/components/ui/PaginationControls";
import { useLeads } from "@/hooks/leads/useLeads";
import type { Filter } from "@gloo-work-portal/types/api";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useRouter, useSearchParams } from "next/navigation";
import { columns } from "../../app/dashboard/leads/columns";

export function LeadsTable({
    searchInput,
    filter,
}: {
    searchInput: string;
    filter?: Filter;
}) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const sortBy = searchParams.get("sortBy") || "";
    const sortOrder =
        (searchParams.get("sortOrder") as "asc" | "desc") || "asc";
    const page = searchParams.get("page") as string;
    const limit = (searchParams.get("limit") as string) ?? undefined;

    const { data, isLoading, isError } = useLeads({
        limit,
        page,
        search: searchInput
            ? {
                  by: "multi",
                  value: searchInput,
              }
            : undefined,
        sort: { by: sortBy, value: sortOrder },
        filter,
    });

    if (isError) {
        return <PageError />;
    }

    if (isLoading) {
        return <PageLoading />;
    }

    return (
        <div className="flex h-full w-full flex-col justify-between p-8">
            {/* Table */}
            <div className="overflow-auto">
                <DataTable
                    columns={columns}
                    data={data?.leads ?? []}
                    onRowClick={(lead) =>
                        router.push(
                            `/dashboard/leads/${lead.id}?redirectView=table`
                        )
                    }
                />
            </div>

            {/* Pagination */}
            {data && (
                <div className="pt-6">
                    <PaginationControls data={data} limit={limit} />
                </div>
            )}
        </div>
    );
}
