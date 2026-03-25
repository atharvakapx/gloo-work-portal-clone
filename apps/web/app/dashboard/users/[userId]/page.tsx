"use client";

import { UserDetails } from "@/components/users/user-details";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useParams } from "next/navigation";

export default function UserDetailsPage() {
    const params = useParams();
    const userId = params.userId as string;
    const { data: session } = useSession();

    const { data, isLoading, isError } = useUser(userId);

    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;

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
            <UserDetails
                canViewRates={isAdmin}
                canManageLeave={isAdmin}
                canManageAccess={isAdmin}
                user={data}
            />
        </div>
    );
}
