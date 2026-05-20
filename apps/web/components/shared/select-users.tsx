import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import type { MultiSelectOption } from "@gloo-work-portal/ui/components/multi-select";
import { MultiSelect } from "@gloo-work-portal/ui/components/multi-select";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useCallback, useEffect, useRef, useState } from "react";

type UserDisplayInfo = {
    name?: string | null;
    email?: string | null;
};

type DefaultUser = {
    id: string;
    name?: string | null;
    email?: string | null;
};

type SelectUsersProps = {
    onValueChange: (selectedIds: string[]) => void;
    defaultValue?: string[];
    defaultUsers?: DefaultUser[];
};

function resolveLabel(id: string, info: UserDisplayInfo | undefined): string {
    const name = info?.name?.trim();
    if (name) return name;
    const email = info?.email?.trim();
    if (email) return email;
    return id;
}

export function SelectUsers({
    onValueChange,
    defaultValue = [],
    defaultUsers,
}: SelectUsersProps) {
    const [query, setQuery] = useState("");
    const [selectedUserIds, setSelectedUserIds] =
        useState<string[]>(defaultValue);

    // Stable map of userId -> { name, email } for all users we've seen
    const userMapRef = useRef<Map<string, UserDisplayInfo>>(new Map());

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchUsers({
        q: debouncedQuery,
        includeSelf: true,
    });

    // Pre-populate the cache with known assignees passed by the caller (e.g.
    // existing task assignees on edit) so their chips don't fall back to id.
    useEffect(() => {
        if (defaultUsers) {
            for (const user of defaultUsers) {
                userMapRef.current.set(user.id, {
                    name: user.name ?? null,
                    email: user.email ?? null,
                });
            }
        }
    }, [defaultUsers]);

    // Update the cache whenever search results arrive.
    useEffect(() => {
        if (searchResults) {
            for (const user of searchResults) {
                userMapRef.current.set(user.id, {
                    name: user.name ?? null,
                    email: user.email ?? null,
                });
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
            label: resolveLabel(user.id, {
                name: user.name,
                email: user.email,
            }),
            value: user.id,
        })
    );

    // Add entries for selected users not present in current search results
    const searchOptionIds = new Set(searchOptions.map((o) => o.value));
    const selectedOptions: MultiSelectOption[] = selectedUserIds
        .filter((id) => !searchOptionIds.has(id))
        .map((id) => ({
            label: resolveLabel(id, userMapRef.current.get(id)),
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
            maxCount={Number.POSITIVE_INFINITY}
        />
    );
}
