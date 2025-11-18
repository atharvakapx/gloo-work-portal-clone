"use client";

import { CreateService } from "@/components/services/create-service";
import { useServices } from "@/hooks/services/useServices";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { columns } from "./columns";

export default function ServicesPage() {
    const { data, isLoading, isError } = useServices();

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
                <h1 className="w-full text-4xl font-semibold">Services</h1>
                <CreateService />
            </div>

            <div className="flex-1 overflow-auto p-8 pt-4">
                <DataTable columns={columns} data={data.services} />
            </div>
        </>
    );
}
