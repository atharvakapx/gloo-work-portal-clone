import { useSearchProjects } from "@/hooks/projects/useSearchProjects";
import type { SearchProjectResult } from "@gloo-work-portal/api-types";
import { Dropdown } from "@gloo-work-portal/ui/components/dropdown";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

type ProjectType = {
    id: string;
    title: string;
};

export function SelectProject({ defaultData }: { defaultData?: ProjectType }) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<ProjectType | null>(
        defaultData ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const shouldFetch = debouncedQuery.length >= 2;

    const { data: searchResults, isLoading } = useSearchProjects(
        {
            q: query,
        },
        shouldFetch
    );

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("projectId", defaultData.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selected: SearchProjectResult) => {
        setSelected(selected);
        setValue("projectId", selected.id);
    };

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="projectId">Project</Label>
            <Dropdown
                getLabel={(p) => p.title}
                getSelectedValue={(p) => p.id}
                selectedOption={selected ?? undefined}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchQuery={query}
                options={searchResults}
                isLoading={isLoading}
                placeholder="Type at least 2 characters"
            />

            {errors.projectId && (
                <p className="text-sm text-red-500">
                    {errors.projectId.message as string}
                </p>
            )}
        </div>
    );
}
