"use client";

import type { ProjectAccess } from "@gloo-work-portal/api-types";
import { Label } from "@gloo-work-portal/ui/components/label";
import { MultiSelect } from "@gloo-work-portal/ui/components/multi-select";
import { useMemo, useState } from "react";
import { useFormContext } from "react-hook-form";

type SelectProjectUsersProps = {
    team: ProjectAccess[];
    onValueChange?: (selectedIds: string[]) => void;
    defaultValue?: string[];
};

export function SelectProjectUsers({
    team,
    onValueChange,
    defaultValue = [],
}: SelectProjectUsersProps) {
    const {
        setValue,
        formState: { errors },
    } = useFormContext();

    const [selectedUserIds, setSelectedUserIds] =
        useState<string[]>(defaultValue);
    const [query, setQuery] = useState("");

    // Filter team members based on search query
    const filteredUsers = useMemo(() => {
        if (!query) return team;
        const lowerQuery = query.toLowerCase();
        return team.filter((member) =>
            member.user.name.toLowerCase().includes(lowerQuery)
        );
    }, [team, query]);

    const options = filteredUsers.map((member) => ({
        label: member.user.name,
        value: member.user.id,
    }));

    const handleChange = (selectedIds: string[]) => {
        setSelectedUserIds(selectedIds);
        setValue("userIds", selectedIds);
        onValueChange?.(selectedIds);
    };

    return (
        <div className="flex w-full flex-col gap-3">
            <Label
                htmlFor="userIds"
                className="text-card-foreground font-semibold"
            >
                Select Users *
            </Label>
            <MultiSelect
                options={options}
                onValueChange={handleChange}
                defaultValue={selectedUserIds}
                onSearchChange={setQuery}
                searchValue={query}
                loading={false}
                placeholder="Search and select team members..."
            />
            {errors.userIds && (
                <p className="text-sm text-red-500">
                    {errors.userIds.message as string}
                </p>
            )}
        </div>
    );
}
