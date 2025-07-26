"use client";

import { CreateUser } from "@/components/users/create-user";
import { useUsers } from "@/hooks/users/useUsers";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useRouter } from "next/navigation";
import { columns } from "./columns";

export default function UsersPage() {
    const { data, isLoading, isError } = useUsers();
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
                <h1 className="text-4xl font-semibold">Users</h1>

                <CreateUser />
            </div>

            <DataTable
                columns={columns}
                data={data.users}
                onRowClick={(data) =>
                    router.push(`/dashboard/users/${data.id}`)
                }
            />
        </div>
    );
}
