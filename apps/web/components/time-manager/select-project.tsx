import { useSearchProjects } from "@/hooks/projects/useSearchProjects";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

type ProjectType = {
    id: string;
    title: string;
};

type SelectProjectProps = {
    defaultData?: ProjectType;
    projectType?: "retainer" | "project";
    label?: string;
};

export function SelectProject({
    defaultData,
    projectType,
    label = "Project",
}: SelectProjectProps) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<ProjectType | null>(
        defaultData ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const { data: searchResults, isLoading } = useSearchProjects({
        q: debouncedQuery,
        type: projectType,
    });

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("projectId", defaultData.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selectedId: string) => {
        const selectedProject = searchResults?.find(
            (project) => project.id === selectedId
        );
        setSelected(selectedProject || null);
        setValue("projectId", selectedId);
    };

    const baseOptions = (searchResults || []).map((project) => ({
        label: project.title,
        value: project.id,
    }));

    const options =
        selected && !baseOptions.some((o) => o.value === selected.id)
            ? [{ label: selected.title, value: selected.id }, ...baseOptions]
            : baseOptions;

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="projectId">{label}</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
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
