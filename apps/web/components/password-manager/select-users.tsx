import { useSearchUsers } from "@/hooks/search/useSearchUsers";
import type { Password, SearchUserResult } from "@gloo-work-portal/api-types";
import { Label } from "@gloo-work-portal/ui/components/label";
import { MultiSelectDropdown } from "@gloo-work-portal/ui/components/multi-select-dropdown";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

export function SelectUsers({ defaultData }: { defaultData?: Password }) {
    const {
        setValue,
        formState: { errors },
    } = useFormContext();

    const [query, setQuery] = useState("");
    const [selectedUsers, setSelectedUsers] = useState<SearchUserResult[]>([]);

    const debouncedQuery = useDebounce(query, 500); // Debounce search

    const shouldFetch = debouncedQuery.length >= 2;

    const { data: searchResults, isLoading } = useSearchUsers(
        {
            q: debouncedQuery,
        },
        shouldFetch
    );

    console.log({ defaultData });

    useEffect(() => {
        if (defaultData?.sharedWithUsers) {
            console.log(defaultData.sharedWithUsers);
            setSelectedUsers(defaultData.sharedWithUsers);
            setValue(
                "sharedWithUsers",
                defaultData.sharedWithUsers.map((u) => u.id)
            );
        }
    }, [defaultData, setValue]);

    const handleChange = (selected: SearchUserResult[]) => {
        setSelectedUsers(selected);
        setValue(
            "sharedWithUsers",
            selected.map((u) => u.id)
        );
    };

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="sharedWithUsers">Select Users</Label>
            <MultiSelectDropdown
                getLabel={(d) => d.name}
                getSelectedValue={(d) => d.id}
                selectedOptions={selectedUsers}
                onChange={handleChange}
                onSearchChange={setQuery}
                searchQuery={query}
                options={searchResults}
                isLoading={isLoading}
                placeholder="Type at least 2 characters to search users"
            />

            {errors.sharedWithUsers && (
                <p className="text-sm text-red-500">
                    {errors.sharedWithUsers.message as string}
                </p>
            )}
        </div>
    );
}
