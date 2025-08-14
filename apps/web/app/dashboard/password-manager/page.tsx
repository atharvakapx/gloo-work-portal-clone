"use client";

import { CreatePassword } from "@/components/password-manager/create-password";
import { RenderPasswords } from "@/components/password-manager/render-passwords";
import { useUserPasswords } from "@/hooks/passwords/useUserPasswords";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export default function PasswordManagerPage() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const searchQuery = searchParams.get("search") ?? "";
    const [input, setInput] = useState("");

    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const { data, isLoading, isError } = useUserPasswords({
        userId: session?.user.id as string,
        search: {
            by: "name",
            value: searchQuery,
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

    function handleSearch() {
        const params = new URLSearchParams(searchParams.toString());
        if (input) {
            params.set("search", input);
        } else {
            params.delete("search");
        }
        router.replace(`?${params.toString()}`);
    }

    function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter") {
            //     handleSearch();
        }
    }

    return (
        <div className="h-full max-h-full w-full space-y-8 overflow-auto p-8">
            <div className="flex w-full items-center justify-center">
                <div className="flex items-center gap-2">
                    <Search size={20} className="translate-x-10" />
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        className="w-full max-w-60 pl-10"
                        placeholder="Search by name"
                        onKeyDown={handleInputKeyDown}
                    />
                    <Button onClick={handleSearch} variant={"outline"}>
                        Search
                    </Button>
                </div>
            </div>

            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Password Manager</h1>

                <CreatePassword />
            </div>

            <RenderPasswords user={user} data={data.passwords} />
        </div>
    );
}
