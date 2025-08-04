"use client";

import { CreatePassword } from "@/components/password-manager/create-password";
import { RenderPasswords } from "@/components/password-manager/render-passwords";
import { usePasswords } from "@/hooks/passwords/usePasswords";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";

export default function PasswordManagerPage() {
    const { data, isLoading, isError } = usePasswords();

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

                <CreatePassword />
            </div>

            <RenderPasswords data={data.passwords} />
        </div>
    );
}
