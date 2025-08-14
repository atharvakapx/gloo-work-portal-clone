"use client";
import type { ProjectAccess } from "@gloo-work-portal/api-types";
import { Dropdown } from "@gloo-work-portal/ui/components/dropdown";
import { Label } from "@gloo-work-portal/ui/components/label";
import { useCallback, useMemo, useState } from "react";
import { useFormContext } from "react-hook-form";

type UserType = {
    id: string;
    name: string;
};

export function SelectResponser({ team }: { team: ProjectAccess[] }) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<UserType | null>(null);

    const {
        formState: { errors },
        setValue,
    } = useFormContext();

    const handleChange = useCallback(
        (selected: UserType) => {
            setSelected(selected);
            setValue("responseBy", selected.id);
        },
        [setValue]
    );

    const handleSearchChange = useCallback((q: string) => {
        setQuery(q);
    }, []);

    const filteredUsers = useMemo(() => {
        const allUsers = team.map((t) => t.user);
        const lowerQuery = query.toLowerCase();
        return lowerQuery.length < 2
            ? allUsers
            : allUsers.filter((user) =>
                  user.name.toLowerCase().includes(lowerQuery)
              );
    }, [team, query]);

    return (
        <div className="flex w-full flex-col gap-2">
            <Label htmlFor="responseBy">Response by *</Label>
            <Dropdown
                getLabel={(d) => d.name}
                getSelectedValue={(d) => d.id}
                selectedOption={selected ?? undefined}
                onChange={handleChange}
                onSearchChange={handleSearchChange}
                searchQuery={query}
                options={filteredUsers}
                placeholder="Type at least 2 characters"
            />

            {errors.responseBy && (
                <p className="text-sm text-red-500">
                    {errors.responseBy.message as string}
                </p>
            )}
        </div>
    );
}
