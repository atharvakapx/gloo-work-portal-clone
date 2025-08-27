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
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Team Directory</h1>
            </div>

            <div className="flex-1 overflow-auto p-8 pt-4">
                <RenderTeamDirectory data={filteredUsers} />
            </div>
        </>
    );
}
