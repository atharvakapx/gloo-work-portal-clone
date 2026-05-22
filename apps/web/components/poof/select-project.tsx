import { useProjects } from "@/hooks/projects/useProjects";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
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

    const debouncedQuery = useDebounce(query, 500);

    const { data, isLoading } = useProjects({
        search: {
            by: "title",
            value: debouncedQuery,
        },
    });

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("projectId", defaultData.id);
            setValue("project", defaultData);
        }
    }, [defaultData, setValue]);

    const handleChange = (selectedId: string) => {
        const selectedProject = data?.pages
            .flatMap((page) => page.projects)
            .find((p) => p.id === selectedId);

        setSelected(selectedProject || null);
        setValue("projectId", selectedId);
        setValue("project", selectedProject);
    };

    const baseOptions =
        data?.pages
            .flatMap((page) => page.projects)
            .map((p) => ({
                label: p.title,
                value: p.id,
            })) ?? [];

    const options =
        selected && !baseOptions.some((o) => o.value === selected.id)
            ? [{ label: selected.title, value: selected.id }, ...baseOptions]
            : baseOptions;

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="projectId">Project</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Search projects..."
            />

            {errors.projectId && (
                <p className="text-sm text-red-500">
                    {errors.projectId.message as string}
                </p>
            )}
        </div>
    );
}
