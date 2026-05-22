import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import type { SearchUserResult } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext, type FieldErrors } from "react-hook-form";

export function SelectUser({
    defaultData,
    index,
}: {
    defaultData?: SearchUserResult;
    index: number;
}) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<SearchUserResult | null>(
        defaultData ?? null
    );

    const debouncedQuery = useDebounce(query, 500);
    const { data: searchResults, isLoading } = useSearchUsers({
        q: debouncedQuery,
        includeSelf: true,
    });

    const {
        setValue,
        watch,
        formState: { errors },
    } = useFormContext();

    // Watch the current userId in the array
    const currentUserId = watch(`assignedUsers.${index}.userId`);

    useEffect(() => {
        if (defaultData) {
            setSelected(defaultData);
            setValue(`assignedUsers.${index}.userId`, defaultData.id);
        }
    }, [defaultData, index, setValue]);

    const handleChange = (selectedId: string) => {
        const picked = searchResults?.find((u) => u.id === selectedId);
        setSelected(picked ?? null);
        setValue(`assignedUsers.${index}.userId`, selectedId);
    };

    const baseOptions = (searchResults || []).map((u) => ({
        label: u.name,
        value: u.id,
    }));

    const options =
        selected && !baseOptions.some((o) => o.value === selected.id)
            ? [{ label: selected.name, value: selected.id }, ...baseOptions]
            : baseOptions;

    const error = (errors.assignedUsers as FieldErrors[] | undefined)?.[index]
        ?.userId?.message as string | undefined;

    return (
        <div className="flex w-full flex-col gap-3">
            <Label>User</Label>
            <Combobox
                options={options}
                value={currentUserId || ""}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Search users..."
            />

            {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
    );
}
