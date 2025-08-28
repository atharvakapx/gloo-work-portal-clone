import { useDepartments } from "@/hooks/departments/useDepartments";
import { Dropdown } from "@gloo-work-portal/ui/components/dropdown";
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

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const shouldFetch = debouncedQuery.length >= 2;

    const { data: searchResults, isLoading } = useDepartments(
        {
            search: {
                by: "name",
                value: query,
            },
        },
        shouldFetch
    );

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("departmentId", defaultData.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selected: DepartmentType) => {
        setSelected(selected);
        setValue("departmentId", selected.id);
    };

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="departmentId">Select Department</Label>
            <Dropdown
                getLabel={(d) => d.name}
                getSelectedValue={(d) => d.id}
                selectedOption={selected ?? undefined}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchQuery={query}
                options={searchResults?.departments.map((c) => ({
                    name: c.name,
                    id: c.id,
                }))}
                isLoading={isLoading}
                placeholder="Type at least 2 characters"
            />

            {errors.departmentId && (
                <p className="text-sm text-red-500">
                    {errors.departmentId.message as string}
                </p>
            )}
        </div>
    );
}
