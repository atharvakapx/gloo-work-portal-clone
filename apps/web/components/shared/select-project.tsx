import { useSearchProjects } from "@/hooks/projects/useSearchProjects";
import type { SearchProjectResult } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";

export function SelectProject({
    defaultData,
    clientId,
}: {
    defaultData?: SearchProjectResult;
    clientId?: string;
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

    const prevClientId = useRef(clientId);

    // Reset selected project when clientId changes (but not on initial load)
    useEffect(() => {
        if (prevClientId.current && prevClientId.current !== clientId) {
            setSelected(null);
            setValue("projectId", "");
            setQuery("");
        }
        prevClientId.current = clientId;
    }, [clientId, setValue]);

    const { data: searchResults, isLoading } = useSearchProjects(
        {
            q: debouncedQuery,
            clientId,
        },
        clientId === undefined || !!clientId
    );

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

    const isDisabled = clientId !== undefined && !clientId;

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
                disabled={isDisabled}
                placeholder={
                    isDisabled ? "Select a client first" : "Select a project"
                }
            />

            {errors.projectId && (
                <p className="text-sm text-red-500">
                    {errors.projectId.message as string}
                </p>
            )}
        </div>
    );
}
