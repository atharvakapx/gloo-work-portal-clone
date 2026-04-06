"use client";

import { CreateTaskTemplate } from "@/components/task-template/create-task-template";
import { UpdateTaskTemplate } from "@/components/task-template/update-task-template";
import { ViewTaskTemplate } from "@/components/task-template/view-task-template";
import { useTaskTemplateCategories } from "@/hooks/task-template-categories/useTaskTemplateCategories";
import { useTaskTemplates } from "@/hooks/task-templates/useTaskTemplates";
import { useSession } from "@/lib/auth";
import type { TaskTemplate } from "@gloo-work-portal/api-types";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { Search } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { getColumns } from "./columns";

export default function TemplatesPage() {
    const [searchValue, setSearchValue] = useState("");
    const [categoryFilter, setCategoryFilter] = useState<string>("");
    const { data: session } = useSession();

    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;

    const { data: categoriesData } = useTaskTemplateCategories(
        { limit: "500" },
        true
    );

    const { data, isLoading, isError } = useTaskTemplates({
        search: searchValue ? { by: "name", value: searchValue } : undefined,
        categoryId: categoryFilter || undefined,
    });

    const [viewTemplateId, setViewTemplateId] = useState<string | null>(null);
    const [editTemplateId, setEditTemplateId] = useState<string | null>(null);

    const handleEdit = useCallback((templateId: string) => {
        setEditTemplateId(templateId);
    }, []);

    const columns = useMemo(
        () => getColumns(isAdmin ?? false, handleEdit),
        [isAdmin, handleEdit]
    );

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                {/* Title, Search, and Add Button */}
                <div className="flex w-full items-center justify-between p-8 pb-4">
                    <h1 className="shrink-0 whitespace-nowrap text-4xl font-semibold">
                        Task Templates
                    </h1>

                    <div className="flex items-center gap-4">
                        <div className="relative w-72">
                            <Search className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                            <Input
                                placeholder="Search templates..."
                                value={searchValue}
                                onChange={(e) => setSearchValue(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <CreateTaskTemplate />
                    </div>
                </div>

                {/* Filters */}
                <div className="flex w-full items-center gap-3 px-8 pb-6">
                    <Select
                        value={categoryFilter}
                        onValueChange={(val) =>
                            setCategoryFilter(val === "all" ? "" : val)
                        }
                    >
                        <SelectTrigger className="w-48">
                            <SelectValue placeholder="All Categories" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            {(categoriesData?.taskTemplateCategories ?? []).map(
                                (cat) => (
                                    <SelectItem key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </SelectItem>
                                )
                            )}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="h-full flex-1 overflow-auto p-8 pt-4">
                {isLoading ? (
                    <PageLoading />
                ) : isError ? (
                    <PageError />
                ) : data ? (
                    <DataTable
                        columns={columns}
                        data={data.taskTemplates}
                        onRowClick={(row: TaskTemplate) =>
                            setViewTemplateId(row.id)
                        }
                    />
                ) : null}
            </div>

            {viewTemplateId && (
                <ViewTaskTemplate
                    open={!!viewTemplateId}
                    setOpen={(open) => {
                        if (!open) setViewTemplateId(null);
                    }}
                    templateId={viewTemplateId}
                />
            )}

            {editTemplateId && (
                <UpdateTaskTemplate
                    open={!!editTemplateId}
                    setOpen={(open: boolean) => {
                        if (!open) setEditTemplateId(null);
                    }}
                    templateId={editTemplateId}
                />
            )}
        </>
    );
}
