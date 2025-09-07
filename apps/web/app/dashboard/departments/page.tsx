"use client";

import { CreateDepartment } from "@/components/departments/create-department";
import { PaginationControls } from "@/components/ui/PaginationControls";
import { useDepartments } from "@/hooks/departments/useDepartments";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useSearchParams } from "next/navigation";
import { columns } from "./columns";

export default function DepartmentsPage() {
    const searchParams = useSearchParams();
    const page = searchParams.get("page") as string;
    const limit = (searchParams.get("limit") as string) ?? undefined;

    const { data, isLoading, isError } = useDepartments({
        page,
        limit,
    });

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
                <h1 className="text-4xl font-semibold">Departments</h1>
                <CreateDepartment />
            </div>

            <div className="flex h-full w-full flex-1 flex-col justify-between overflow-auto p-8 pt-4">
                <DataTable columns={columns} data={data.departments} />

                <PaginationControls data={data} limit={limit} />
            </div>
        </>
    );
}
