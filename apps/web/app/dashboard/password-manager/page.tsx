"use client";

import { CreatePassword } from "@/components/password-manager/create-password";
import { RenderPasswords } from "@/components/password-manager/render-passwords";
import { useUserPasswords } from "@/hooks/passwords/useUserPasswords";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useMemo } from "react";

export default function PasswordManagerPage() {
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const { data, isLoading, isError } = useUserPasswords({
        userId: session?.user.id as string,
    });

    const canCreatePassword = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.PASSWORD_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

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
        <div className="h-full max-h-full w-full space-y-8 overflow-auto p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Password Manager</h1>

                {canCreatePassword && <CreatePassword />}
            </div>

            <RenderPasswords
                canEdit={canCreatePassword}
                data={data.passwords}
            />
        </div>
    );
}
