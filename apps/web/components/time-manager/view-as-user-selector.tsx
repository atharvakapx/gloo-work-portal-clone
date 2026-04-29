"use client";

import type { TimeManagerAdminUser } from "@gloo-work-portal/api-types";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { useMemo } from "react";

const EMPTY_USERS: TimeManagerAdminUser[] = [];
const SELF_VALUE = "__self__";

type Props = {
    sessionUserId: string;
    sessionUserName: string;
    users: TimeManagerAdminUser[] | undefined;
    isLoading: boolean;
    value: string;
    onChange: (userId: string) => void;
};

export function ViewAsUserSelector({
    sessionUserId,
    sessionUserName,
    users,
    isLoading,
    value,
    onChange,
}: Props) {
    const adminUsers = users ?? EMPTY_USERS;

    const otherUsers = useMemo(
        () => adminUsers.filter((u) => u.id !== sessionUserId),
        [adminUsers, sessionUserId]
    );

    if (isLoading || otherUsers.length === 0) {
        return null;
    }

    const selectValue = value === sessionUserId ? SELF_VALUE : value;

    return (
        <Select
            value={selectValue}
            onValueChange={(next) =>
                onChange(next === SELF_VALUE ? sessionUserId : next)
            }
        >
            <SelectTrigger className="min-w-[220px]">
                <SelectValue placeholder="View calendar as…" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={SELF_VALUE}>
                    {sessionUserName} (Me)
                </SelectItem>
                {otherUsers.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                        {u.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
