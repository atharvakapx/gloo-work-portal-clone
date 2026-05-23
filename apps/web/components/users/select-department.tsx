import { useDepartments } from "@/hooks/departments/useDepartments";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

type DepartmentType = {
    id: string;
    name: string;
};

export function SelectDepartment({
    defaultData,
}: {
    defaultData?: DepartmentType;
}) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<DepartmentType | null>(
        defaultData ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useDepartments({
        search: {
            by: "name",
            value: debouncedQuery,
        },
    });

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("departmentId", defaultData.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selectedId: string) => {
        const selectedDepartment = searchResults?.departments.find(
            (dept) => dept.id === selectedId
        );
        setSelected(
            selectedDepartment
                ? { id: selectedDepartment.id, name: selectedDepartment.name }
                : null
        );
        setValue("departmentId", selectedId);
    };

    const baseOptions = (searchResults?.departments || []).map((dept) => ({
        label: dept.name,
        value: dept.id,
    }));

    const options =
        selected && !baseOptions.some((o) => o.value === selected.id)
            ? [{ label: selected.name, value: selected.id }, ...baseOptions]
            : baseOptions;

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="departmentId">Select Department</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Search departments..."
            />

            {errors.departmentId && (
                <p className="text-sm text-red-500">
                    {errors.departmentId.message as string}
                </p>
            )}
        </div>
    );
}
