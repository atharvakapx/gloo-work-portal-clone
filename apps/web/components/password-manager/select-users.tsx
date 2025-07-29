import { getAllUsers } from "@/hooks/users/useUsers";
import type { User } from "@gloo-work-portal/api-types";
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
    } = useFormContext();

    const [query, setQuery] = useState("");
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

    const debouncedQuery = useDebounce(query, 500); // Debounce search
    const formSelectedUsers = watch("sharedWithUsers");

    useEffect(() => {
        if (formSelectedUsers) {
            setSelectedUsers(formSelectedUsers);
        }
    }, [formSelectedUsers]);

    useEffect(() => {
        if (debouncedQuery.length < 2) {
            setUsers([]);
            return;
        }

        const fetchUsers = async () => {
            setIsLoading(true);
            try {
                const response = await getAllUsers();
                setUsers(response.users);
            } catch (err) {
                console.error("Error fetching users", err);
                setUsers([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchUsers();
    }, [debouncedQuery]);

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
                options={users}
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
