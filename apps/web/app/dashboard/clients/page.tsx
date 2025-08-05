"use client";

import { CreateClient } from "@/components/clients/create-client";
import { useClients } from "@/hooks/clients/useClients";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useRouter } from "next/navigation";
import { columns } from "./columns";

export default function ClientsPage() {
    const { data, isLoading, isError } = useClients();

    const router = useRouter();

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
        <div className="h-full w-full space-y-8 p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Clients</h1>

                <CreateClient />
            </div>

            <DataTable
                columns={columns}
                data={data.clients}
                onRowClick={(data) =>
                    router.push(`/dashboard/clients/${data.id}`)
                }
            />
        </div>
    );
}
