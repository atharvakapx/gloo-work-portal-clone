import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import type { SearchUserResult } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

export function SelectUser({
    defaultData,
}: {
    defaultData?: SearchUserResult;
}) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<SearchUserResult | null>(
        defaultData ?? null
    );

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchUsers({
        q: debouncedQuery,
    });

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue("assignedTo", defaultData.id);
        }
    }, [defaultData, setValue]);

    const handleChange = (selectedId: string) => {
        const selectedUser = searchResults?.find((c) => c.id === selectedId);
        setSelected(selectedUser || null);
        setValue("assignedTo", selectedId);
    };

    const options = (searchResults || []).map((c) => ({
        label: c.name,
        value: c.id,
    }));

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="assignedTo">Assigned To</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Search users..."
            />

            {errors.assignedTo && (
                <p className="text-sm text-red-500">
                    {errors.assignedTo.message as string}
                </p>
            )}
        </div>
    );
}
