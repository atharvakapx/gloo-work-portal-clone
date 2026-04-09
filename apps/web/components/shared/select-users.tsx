import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import type { MultiSelectOption } from "@gloo-work-portal/ui/components/multi-select";
import { MultiSelect } from "@gloo-work-portal/ui/components/multi-select";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useCallback, useEffect, useRef, useState } from "react";

type SelectUsersProps = {
    onValueChange: (selectedIds: string[]) => void;
    defaultValue?: string[];
};

export function SelectUsers({
    onValueChange,
    defaultValue = [],
}: SelectUsersProps) {
    const [query, setQuery] = useState("");
    const [selectedUserIds, setSelectedUserIds] =
        useState<string[]>(defaultValue);

    // Keep a stable map of userId -> label for all users we've seen
    const userMapRef = useRef<Map<string, string>>(new Map());

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchUsers({
        q: debouncedQuery,
    });

    // Update the user map whenever search results change
    useEffect(() => {
        if (searchResults) {
            for (const user of searchResults) {
                userMapRef.current.set(user.id, user.name);
            }
        }
    }, [searchResults]);

    const defaultValueKey = defaultValue.join(",");

    useEffect(() => {
        setSelectedUserIds(defaultValue);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [defaultValueKey]);

    const handleChange = useCallback(
        (selectedIds: string[]) => {
            setSelectedUserIds(selectedIds);
            onValueChange(selectedIds);
        },
        [onValueChange]
    );

    // Merge search results with cached labels for selected users
    const searchOptions: MultiSelectOption[] = (searchResults || []).map(
        (user) => ({
            label: user.name,
            value: user.id,
        })
    );

    // Add entries for selected users not present in current search results
    const searchOptionIds = new Set(searchOptions.map((o) => o.value));
    const selectedOptions: MultiSelectOption[] = selectedUserIds
        .filter((id) => !searchOptionIds.has(id))
        .map((id) => ({
            label: userMapRef.current.get(id) ?? id,
            value: id,
        }));

    const options = [...selectedOptions, ...searchOptions];

    return (
        <MultiSelect
            options={options}
            onValueChange={handleChange}
            defaultValue={selectedUserIds}
            onSearchChange={setQuery}
            searchValue={query}
            loading={isLoading}
            placeholder="Search and select users..."
        />
    );
}
