import { useSearchProjects } from "@/hooks/search/useSearchProjects";
import type { SearchProjectResult } from "@gloo-work-portal/api-types";
import { Dropdown } from "@gloo-work-portal/ui/components/dropdown";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { GlassFormSection } from "@/components/ui/glass";
import { FolderOpen } from "lucide-react";

export function SelectProject() {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<SearchProjectResult | null>(null);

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

    const handleChange = (selected: SearchProjectResult) => {
        setSelected(selected);
        setValue("projectId", selected.id);
    };

    return (
        <GlassFormSection
            title="Select Project"
            description="Choose the project this expense is associated with"
            icon={<FolderOpen className="size-5" />}
        >
            <div className="flex w-full flex-col gap-3">
                <Label
                    htmlFor="projectId"
                    className="text-card-foreground font-semibold"
                >
                    Project
                </Label>
                <Dropdown
                    getLabel={(p) => p.title}
                    getSelectedValue={(p) => p.id}
                    selectedOption={selected ?? undefined}
                    onChange={handleChange}
                    onSearchChange={setQuery}
                    searchQuery={query}
                    options={searchResults}
                    isLoading={isLoading}
                    placeholder="Type at least 2 characters to search projects"
                />

                {errors.projectId && (
                    <p className="text-sm text-red-500">
                        {errors.projectId.message as string}
                    </p>
                )}
            </div>
        </GlassFormSection>
    );
}
