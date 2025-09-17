import { useSearchProjects } from "@/hooks/projects/useSearchProjects";
import type { SearchProjectResult } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useState } from "react";
import { useFormContext } from "react-hook-form";

export function SelectProject({
    defaultData,
}: {
    defaultData?: SearchProjectResult;
}) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<SearchProjectResult | null>(
        defaultData ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchProjects({
        q: debouncedQuery,
    });

    const handleChange = (selectedId: string) => {
        const selectedProject = searchResults?.find(
            (project) => project.id === selectedId
        );
        setSelected(selectedProject || null);
        setValue("projectId", selectedId);
    };

    const options = (searchResults || []).map((project) => ({
        label: project.title,
        value: project.id,
    }));

    return (
        <div className="flex w-full flex-col gap-3">
            <Label
                htmlFor="projectId"
                className="text-card-foreground font-semibold"
            >
                Project
            </Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Select a project"
            />

            {errors.projectId && (
                <p className="text-sm text-red-500">
                    {errors.projectId.message as string}
                </p>
            )}
        </div>
    );
}
