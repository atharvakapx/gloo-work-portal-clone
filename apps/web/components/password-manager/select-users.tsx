import { useSearchUsers } from "@/hooks/search/useSearchUsers";
import { Label } from "@gloo-work-portal/ui/components/label";
import { MultiSelectDropdown } from "@gloo-work-portal/ui/components/multi-select-dropdown";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

export function SelectUsers() {
    const {
        setValue,
        watch,
        formState: { errors },
        getValues,
    } = useFormContext();

    const [query, setQuery] = useState("");
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

    const debouncedQuery = useDebounce(query, 500); // Debounce search
    const formSelectedUsers = watch("sharedWithUsers");

    const shouldFetch = debouncedQuery.length >= 2;

    const {
        data: searchResults,
        isLoading,
        isError,
    } = useSearchUsers(
        {
            q: debouncedQuery,
        },
        shouldFetch
    );

    useEffect(() => {
        if (formSelectedUsers) {
            setSelectedUsers(formSelectedUsers);
        }
    }, [formSelectedUsers]);

    const handleChange = (selectedIds: string[]) => {
        setSelectedUsers(selectedIds);
        setValue("sharedWithUsers", selectedIds);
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
