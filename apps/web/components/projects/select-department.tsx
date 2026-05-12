import { useDepartmentOptions } from "@/hooks/departments/useDepartmentOptions";
import type { DepartmentOption } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { useState } from "react";
import { useFormContext } from "react-hook-form";

type SelectDepartmentProps = {
    index: number;
    defaultDepartment?: DepartmentOption;
    excludeDepartmentIds?: string[];
};

export function SelectDepartment({
    index,
    defaultDepartment,
    excludeDepartmentIds,
}: SelectDepartmentProps) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<DepartmentOption | null>(
        defaultDepartment ?? null
    );

    const { setValue } = useFormContext();

    const { data: options = [], isLoading } = useDepartmentOptions();

    const handleChange = (selectedId: string) => {
        const dept = options.find((d) => d.id === selectedId);
        setSelected(dept ?? null);
        setValue(`departments.${index}.departmentId`, selectedId);
    };

    const lowerQuery = query.trim().toLowerCase();

    const filtered = options
        .filter(
            (d) =>
                !excludeDepartmentIds?.includes(d.id) || d.id === selected?.id
        )
        .filter(
            (d) => !lowerQuery || d.name.toLowerCase().includes(lowerQuery)
        );

    const optionDepts =
        selected && !filtered.some((d) => d.id === selected.id)
            ? [selected, ...filtered]
            : filtered;

    return (
        <Combobox
            options={optionDepts.map((d) => ({ label: d.name, value: d.id }))}
            value={selected?.id || ""}
            onChange={handleChange}
            onSearchChange={setQuery}
            searchValue={query}
            loading={isLoading}
            placeholder="Select department or search..."
        />
    );
}
