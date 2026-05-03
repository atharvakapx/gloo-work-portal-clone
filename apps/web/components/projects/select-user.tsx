import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import type { SearchUserResult } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useState } from "react";
import { useFormContext } from "react-hook-form";

type SelectUserProps = {
    index: number;
    defaultUser?: SearchUserResult;
    excludeUserIds?: string[];
};

export function SelectUser({
    index,
    defaultUser,
    excludeUserIds,
}: SelectUserProps) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<SearchUserResult | null>(
        defaultUser ?? null
    );

    const { setValue } = useFormContext();

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchUsers({
        q: debouncedQuery,
        includeSelf: true,
    });

    const handleChange = (selectedId: string) => {
        const selectedUser = searchResults?.find(
            (user) => user.id === selectedId
        );
        setSelected(selectedUser || null);
        setValue(`items.${index}.userId`, selectedId);
    };

    const filteredResults = (searchResults || []).filter(
        (user) => !excludeUserIds?.includes(user.id) || user.id === selected?.id
    );

    const optionUsers =
        selected && !filteredResults.some((u) => u.id === selected.id)
            ? [selected, ...filteredResults]
            : filteredResults;

    const options = optionUsers.map((user) => ({
        label: user.name,
        value: user.id,
    }));

    return (
        <Combobox
            options={options}
            value={selected?.id || ""}
            onChange={handleChange}
            onSearchChange={setQuery}
            searchValue={query}
            loading={isLoading}
            placeholder="Select user or search..."
        />
    );
}
