"use client";

import { TeamDirectoryUserDetails } from "@/components/team-directory/TeamDirectoryUserDetails";
import { useTeamDirectoryUser } from "@/hooks/team-directory/useTeamDirectoryUser";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useParams } from "next/navigation";

export default function TeamDirectoryUserPage() {
    const params = useParams();
    const userId = params.userId as string;

    const { data, isLoading, isError } = useTeamDirectoryUser(userId);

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
        <div className="flex max-h-full w-full justify-center overflow-auto">
            <TeamDirectoryUserDetails user={data} />
        </div>
    );
}
