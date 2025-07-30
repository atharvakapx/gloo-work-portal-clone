"use client";

import { RenderTeamDirectory } from "@/components/team-directory/RenderTeamDirectory";
import { useUsers } from "@/hooks/users/useUsers";
import { useSession } from "@/lib/auth";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useMemo } from "react";

export default function UsersPage() {
    const { data: session } = useSession();
    const { data, isLoading, isError } = useUsers();

    const filteredUsers =
        useMemo(() => {
            if (!session?.user?.id) return data?.users;
            return data?.users.filter((user) => user.id !== session.user.id);
        }, [data?.users, session?.user?.id]) || [];

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    if (!data) {
        return null;
    }

    return (
        <div className="h-full w-full space-y-8 p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Team Directory</h1>
            </div>

            <RenderTeamDirectory data={filteredUsers} />
        </div>
    );
}
