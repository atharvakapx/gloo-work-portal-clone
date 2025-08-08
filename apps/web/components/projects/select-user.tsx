import { useSearchUsers } from "@/hooks/search/useSearchUsers";
import type { SearchUserResult } from "@gloo-work-portal/api-types";
import { Dropdown } from "@gloo-work-portal/ui/components/dropdown";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useState } from "react";
import { useFormContext } from "react-hook-form";

type SelectUserProps = {
    index: number;
    defaultUser?: SearchUserResult;
};

export function SelectUser({ index, defaultUser }: SelectUserProps) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<SearchUserResult | null>(
        defaultUser ?? null
    );

    const { setValue } = useFormContext();

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const shouldFetch = debouncedQuery.length >= 2;

    const { data: searchResults, isLoading } = useSearchUsers(
        {
            q: query,
        },
        shouldFetch
    );

    const handleChange = (selected: SearchUserResult) => {
        setSelected(selected);
        setValue(`items.${index}.userId`, selected.id);
    };

    return (
        <Dropdown
            getLabel={(d) => d.name}
            getSelectedValue={(d) => d.id}
            selectedOption={selected ?? undefined}
            onChange={handleChange}
            onSearchChange={setQuery}
            searchQuery={query}
            options={searchResults}
            isLoading={isLoading}
            placeholder="Type at least 2 characters"
        />
    );
}
