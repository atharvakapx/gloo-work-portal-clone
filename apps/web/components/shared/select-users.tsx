import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import { MultiSelect } from "@gloo-work-portal/ui/components/multi-select";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";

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

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchUsers({
        q: debouncedQuery,
    });

    useEffect(() => {
        setSelectedUserIds(defaultValue);
    }, [defaultValue]);

    const handleChange = (selectedIds: string[]) => {
        setSelectedUserIds(selectedIds);
        onValueChange(selectedIds);
    };

    const options = (searchResults || []).map((user) => ({
        label: user.name,
        value: user.id,
    }));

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
