"use client";

import { UserDetails } from "@/components/users/user-details";
import { useUser } from "@/hooks/users/userUser";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useParams } from "next/navigation";

export default function UserDetailsPage() {
    const params = useParams();
    const userId = params.userId as string;

    const { data, isLoading, isError } = useUser(userId);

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
            <UserDetails user={data} />
        </div>
    );
}
