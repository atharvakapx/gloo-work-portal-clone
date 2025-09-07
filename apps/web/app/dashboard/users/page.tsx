"use client";

import { PaginationControls } from "@/components/ui/PaginationControls";
import { CreateUser } from "@/components/users/create-user";
import { useUsers } from "@/hooks/users/useUsers";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { columns } from "./columns";

export default function UsersPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const page = searchParams.get("page") as string;
    const limit = (searchParams.get("limit") as string) ?? undefined;

    const [input, setInput] = useState("");
    const debouncedInput = useDebounce(input, 250);

    const { data, isLoading, isError } = useUsers({
        limit,
        page,
        search: {
            by: "name",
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
                    <h1 className="text-4xl font-semibold">Users</h1>
                    <CreateUser />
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
                        data={data?.users ?? []}
                        onRowClick={(data) =>
                            router.push(`/dashboard/users/${data.id}`)
                        }
                    />

                    {data && <PaginationControls data={data} limit={limit} />}
                </div>
            )}
        </>
    );
}
