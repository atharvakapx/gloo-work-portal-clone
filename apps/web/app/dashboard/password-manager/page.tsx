"use client";

import { CreatePassword } from "@/components/password-manager/create-password";
import { RenderPasswords } from "@/components/password-manager/render-passwords";
import { useUserPasswords } from "@/hooks/passwords/useUserPasswords";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { useState } from "react";

export default function PasswordManagerPage() {
    const [input, setInput] = useState("");
    const debouncedInput = useDebounce(input, 250);

    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const { data, isLoading, isError, refetch } = useUserPasswords({
        userId: session?.user.id as string,
        search: {
            by: "name",
            value: debouncedInput,
        },
    });

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    if (!data || !user) {
        return null;
    }

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Password Manager</h1>
                <CreatePassword />
            </div>

            <div className="flex-1 overflow-auto p-8 pt-4">
                <RenderPasswords
                    onInputChange={setInput}
                    input={input}
                    user={user}
                    data={data.passwords}
                    refetch={refetch}
                />
            </div>
        </>
    );
}
