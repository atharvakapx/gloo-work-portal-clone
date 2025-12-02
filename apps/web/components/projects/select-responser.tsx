"use client";
import type { ProjectAccess } from "@gloo-work-portal/api-types";
import { Combobox } from "@gloo-work-portal/ui/components/combobox";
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
        (selectedId: string) => {
            const selectedUser = team.find(
                (t) => t.user.id === selectedId
            )?.user;
            setSelected(
                selectedUser
                    ? { id: selectedUser.id, name: selectedUser.name }
                    : null
            );
            setValue("responseBy", selectedId);
        },
        [setValue, team]
    );

    const handleSearchChange = useCallback((q: string) => {
        setQuery(q);
    }, []);

    const filteredUsers = useMemo(() => {
        const allUsers = team.map((t) => t.user);
        const lowerQuery = query.toLowerCase();
        return lowerQuery.length < 1
            ? allUsers
            : allUsers.filter((user) =>
                  user.name.toLowerCase().includes(lowerQuery)
              );
    }, [team, query]);

    const options = filteredUsers.map((user) => ({
        label: user.name,
        value: user.id,
    }));

    return (
        <div className="mt-1 flex w-full flex-col gap-2">
            <Label htmlFor="responseBy">Response by *</Label>
            <Combobox
                options={options}
                value={selected?.id || ""}
                onChange={handleChange}
                onSearchChange={handleSearchChange}
                searchValue={query}
                placeholder="Search team members..."
            />

            {errors.responseBy && (
                <p className="text-sm text-red-500">
                    {errors.responseBy.message as string}
                </p>
            )}
        </div>
    );
}
