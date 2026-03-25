"use client";

import { RenderTeamDirectory } from "@/components/team-directory/RenderTeamDirectory";
import { useTeamDirectoryUsers } from "@/hooks/team-directory/useTeamDirectoryUsers";
import { useSession } from "@/lib/auth";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

export default function UsersPage() {
    const [input, setInput] = useState("");
    const debouncedInput = useDebounce(input, 250);

    const { data: session } = useSession();
    const { data, isLoading, isError } = useTeamDirectoryUsers({
        search: {
            by: "name",
            value: debouncedInput,
        },
    });

    const filteredUsers =
        useMemo(() => {
            if (!session?.user?.id) return data?.users;
            return data?.users?.filter((user) => user.id !== session.user.id);
        }, [data?.users, session?.user?.id]) || [];

    if (isError) {
        return <PageError />;
    }

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Team Directory</h1>

                <div className="flex w-full max-w-80 items-center gap-2">
                    <Search size={20} className="translate-x-10" />
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        className="w-full pl-10"
                        placeholder="Search by name"
                    />
                </div>
            </div>

            {isLoading ? (
                <PageLoading />
            ) : (
                <div className="flex-1 overflow-auto p-8 pt-4">
                    <RenderTeamDirectory data={filteredUsers} />
                </div>
            )}
        </>
    );
}
