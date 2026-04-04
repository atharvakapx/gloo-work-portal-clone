"use client";

import { CreateTaskTemplateCategory } from "@/components/task-template-category/create-task-template-category";
import { useTaskTemplateCategories } from "@/hooks/task-template-categories/useTaskTemplateCategories";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { columns } from "./columns";

export default function TemplateCategoriesPage() {
    const { data, isLoading, isError } = useTaskTemplateCategories();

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
                <h1 className="w-full text-4xl font-semibold">
                    Template Categories
                </h1>
                <CreateTaskTemplateCategory />
            </div>

            <div className="flex-1 overflow-auto p-8 pt-4">
                <DataTable
                    columns={columns}
                    data={data.taskTemplateCategories}
                />
            </div>
        </>
    );
}
