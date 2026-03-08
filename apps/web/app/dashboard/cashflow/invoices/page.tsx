"use client";

import { PaginationControls } from "@/components/ui/PaginationControls";
import { useCashflowInvoices } from "@/hooks/cashflow/useCashflowInvoices";
import { INVOICE_STATUS } from "@gloo-work-portal/constants/db";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { columns } from "./columns";

const STATUS_OPTIONS = [
    { label: "All", value: "all" },
    ...Object.values(INVOICE_STATUS).map((value) => ({
        label: Capitalize(value),
        value,
    })),
];

export default function CashflowInvoicesPage() {
    const searchParams = useSearchParams();
    const page = searchParams.get("page") as string;
    const limit = (searchParams.get("limit") as string) ?? undefined;
    const sortBy = searchParams.get("sortBy") || "invoiceDate";
    const sortOrder =
        (searchParams.get("sortOrder") as "asc" | "desc") || "desc";

    const [status, setStatus] = useState("new");

    const { data, isLoading, isError } = useCashflowInvoices({
        page,
        limit,
        sort: { by: sortBy, value: sortOrder },
        status: status === "all" ? undefined : status,
    });

    if (isError) {
        return <PageError />;
    }

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 w-full shrink-0 justify-between border-b">
                <div className="flex w-full justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Invoices</h1>
                </div>

                <div className="flex justify-end px-8 pb-6">
                    <Select value={status} onValueChange={setStatus}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            {STATUS_OPTIONS.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {isLoading ? (
                <PageLoading />
            ) : (
                <div className="flex h-full w-full flex-1 flex-col justify-between overflow-auto p-8 pt-4">
                    <DataTable columns={columns} data={data?.invoices ?? []} />

                    {data && <PaginationControls data={data} limit={limit} />}
                </div>
            )}
        </>
    );
}
