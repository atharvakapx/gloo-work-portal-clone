import { Label } from "@gloo-work-portal/ui/components/label";
import { MultiSelectDropdown } from "@gloo-work-portal/ui/components/multi-select-dropdown";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

type User = {
    id: string;
    name: string;
};

export function SelectUsers() {
    const {
        register,
        control,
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
                // const response = await axios.get("/api/users", {
                //     params: { q: debouncedQuery },
                // });
                setUsers([
                    { id: "u123", name: "Alice Admin" },
                    { id: "u456", name: "Bob Builder" },
                ]);
                // setUsers(response.data);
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
