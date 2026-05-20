import { useSearchUsers } from "@/hooks/users/useSearchUsers";
import type { Password, SearchUserResult } from "@gloo-work-portal/api-types";
import { Label } from "@gloo-work-portal/ui/components/label";
import { MultiSelect } from "@gloo-work-portal/ui/components/multi-select";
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

    const debouncedQuery = useDebounce(query, 500);

    const { data: searchResults, isLoading } = useSearchUsers({
        q: debouncedQuery,
    });

    useEffect(() => {
        if (defaultData?.sharedWithUsers) {
            setSelectedUsers(defaultData.sharedWithUsers);
            setValue(
                "sharedWithUsers",
                defaultData.sharedWithUsers.map((u) => u.id)
            );
        }
    }, [defaultData, setValue]);

    const handleChange = (selectedIds: string[]) => {
        const selected = (searchResults || []).filter((user) =>
            selectedIds.includes(user.id)
        );
        setSelectedUsers(selected);
        setValue("sharedWithUsers", selectedIds);
    };

    const options = (searchResults || []).map((user) => ({
        label: user.name,
        value: user.id,
    }));

    const selectedValues = selectedUsers.map((user) => user.id);

    return (
        <div className="col-span-2 flex w-full flex-col gap-2">
            <Label htmlFor="sharedWithUsers">Select Users</Label>
            <MultiSelect
                options={options}
                onValueChange={handleChange}
                defaultValue={selectedValues}
                onSearchChange={setQuery}
                searchValue={query}
                loading={isLoading}
                placeholder="Search and select users..."
            />

            {errors.sharedWithUsers && (
                <p className="text-sm text-red-500">
                    {errors.sharedWithUsers.message as string}
                </p>
            )}
        </div>
    );
}
