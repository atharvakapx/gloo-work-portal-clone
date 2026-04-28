"use client";

import { CreateClient } from "@/components/clients/create-client";
import { PaginationControls } from "@/components/ui/PaginationControls";
import { useClients } from "@/hooks/clients/useClients";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { columns } from "./columns";

export default function ClientsPage() {
    const { data: session } = useSession();
    const userId = session?.user?.id ?? "";
    const { data: user } = useUser(userId, !!userId);
    const canManageClients = hasAppAccess({
        user,
        app: APPS.CLIENT_MANAGER,
        requiredAccessType: APP_ACCESS_TYPES.ADMIN,
    });
    const router = useRouter();
    const searchParams = useSearchParams();
    const page = searchParams.get("page") as string;
    const limit = (searchParams.get("limit") as string) ?? undefined;

    const [input, setInput] = useState("");
    const debouncedInput = useDebounce(input, 250);

    const { data, isLoading, isError } = useClients({
        limit,
        page,
        search: {
            by: "organizationName",
            value: debouncedInput,
        },
    });

    if (isError) {
        return <PageError />;
    }

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 w-full shrink-0 justify-between border-b">
                <div className="flex w-full justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Clients</h1>
                    {canManageClients && <CreateClient />}
                </div>

                <div className="flex justify-end px-8 pb-6">
                    <div className="flex w-full max-w-80 items-center gap-2">
                        <Search size={20} className="translate-x-10" />
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="w-full pl-10"
                            placeholder="Search by name"
                        />
                    </div>
                </div>
            </div>

            {isLoading ? (
                <PageLoading />
            ) : (
                <div className="flex h-full w-full flex-1 flex-col justify-between overflow-auto p-8 pt-4">
                    <DataTable
                        columns={columns}
                        data={data?.clients ?? []}
                        onRowClick={(data) =>
                            router.push(`/dashboard/clients/${data.id}`)
                        }
                    />

                    {data && <PaginationControls data={data} limit={limit} />}
                </div>
            )}
        </>
    );
}
