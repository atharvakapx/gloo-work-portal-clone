"use client";

import { CreateTaskTemplate } from "@/components/task-template/create-task-template";
import { SubtemplateForm } from "@/components/task-template/template-subtask-form";
import { UpdateTaskTemplate } from "@/components/task-template/update-task-template";
import { ViewTaskTemplate } from "@/components/task-template/view-task-template";
import { useSearchClients } from "@/hooks/clients/useSearchClients";
import { useSearchTaskTemplateCategories } from "@/hooks/task-template-categories/useSearchTaskTemplateCategories";
import { useTaskTemplates } from "@/hooks/task-templates/useTaskTemplates";
import { useSession } from "@/lib/auth";
import type {
    SearchClientResult,
    SearchTaskTemplateCategoryResult,
    TaskTemplate,
} from "@gloo-work-portal/api-types";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { DataTable } from "@gloo-work-portal/ui/components/data-table";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { getColumns } from "./columns";

export default function TemplatesPage() {
    const [searchValue, setSearchValue] = useState("");
    const { data: session } = useSession();

    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;

    // Category filter state
    const [categoryQuery, setCategoryQuery] = useState("");
    const [selectedCategory, setSelectedCategory] =
        useState<SearchTaskTemplateCategoryResult | null>(null);
    const debouncedCategoryQuery = useDebounce(categoryQuery, 500);

    const { data: categoryResults, isLoading: categoriesLoading } =
        useSearchTaskTemplateCategories({ q: debouncedCategoryQuery });

    const categoryOptions = useMemo(() => {
        const results = (categoryResults ?? []).map((cat) => ({
            label: cat.name,
            value: cat.id,
        }));

        if (
            selectedCategory &&
            !results.some((o) => o.value === selectedCategory.id)
        ) {
            results.unshift({
                label: selectedCategory.name,
                value: selectedCategory.id,
            });
        }

        return results;
    }, [categoryResults, selectedCategory]);

    // Client filter state
    const [clientQuery, setClientQuery] = useState("");
    const [selectedClient, setSelectedClient] =
        useState<SearchClientResult | null>(null);
    const debouncedClientQuery = useDebounce(clientQuery, 500);

    const { data: clientResults, isLoading: clientsLoading } = useSearchClients(
        { q: debouncedClientQuery }
    );

    const clientOptions = useMemo(() => {
        const results = (clientResults ?? []).map((client) => ({
            label: client.name ?? "Unknown",
            value: client.id,
        }));

        if (
            selectedClient &&
            !results.some((o) => o.value === selectedClient.id)
        ) {
            results.unshift({
                label: selectedClient.name ?? "Unknown",
                value: selectedClient.id,
            });
        }

        return results;
    }, [clientResults, selectedClient]);

    const { data, isLoading, isError } = useTaskTemplates({
        search: searchValue ? { by: "name", value: searchValue } : undefined,
        categoryId: selectedCategory?.id || undefined,
        clientId: selectedClient?.id || undefined,
    });

    const [viewTemplateId, setViewTemplateId] = useState<string | null>(null);
    const [editTemplateId, setEditTemplateId] = useState<string | null>(null);
    const [addSubtaskTemplateId, setAddSubtaskTemplateId] = useState<
        string | null
    >(null);

    const handleEdit = useCallback((templateId: string) => {
        setEditTemplateId(templateId);
    }, []);

    const handleAddSubtask = useCallback((templateId: string) => {
        setAddSubtaskTemplateId(templateId);
    }, []);

    const columns = useMemo(
        () => getColumns(isAdmin ?? false, handleEdit, handleAddSubtask),
        [isAdmin, handleEdit, handleAddSubtask]
    );

    const handleCategoryChange = useCallback(
        (selectedId: string) => {
            if (!selectedId) {
                setSelectedCategory(null);
                return;
            }
            const cat = categoryResults?.find((c) => c.id === selectedId);
            setSelectedCategory(cat || null);
        },
        [categoryResults]
    );

    const handleClientChange = useCallback(
        (selectedId: string) => {
            if (!selectedId) {
                setSelectedClient(null);
                return;
            }
            const client = clientResults?.find((c) => c.id === selectedId);
            setSelectedClient(client || null);
        },
        [clientResults]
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
                    <div className="w-48">
                        <Combobox
                            options={categoryOptions}
                            value={selectedCategory?.id || ""}
                            onChange={handleCategoryChange}
                            onSearchChange={setCategoryQuery}
                            searchValue={categoryQuery}
                            loading={categoriesLoading}
                            placeholder="All Categories"
                        />
                    </div>

                    <div className="w-48">
                        <Combobox
                            options={clientOptions}
                            value={selectedClient?.id || ""}
                            onChange={handleClientChange}
                            onSearchChange={setClientQuery}
                            searchValue={clientQuery}
                            loading={clientsLoading}
                            placeholder="All Clients"
                        />
                    </div>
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

            {addSubtaskTemplateId && (
                <SubtemplateForm
                    open={!!addSubtaskTemplateId}
                    templateId={addSubtaskTemplateId}
                    onClose={() => setAddSubtaskTemplateId(null)}
                    onSaved={() => setAddSubtaskTemplateId(null)}
                />
            )}
        </>
    );
}
