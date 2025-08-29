"use client";

import { useInfiniteScroll } from "@/hooks/general/useInfiniteScroll";
import { useUserPasswords } from "@/hooks/passwords/useUserPasswords";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { Input } from "@gloo-work-portal/ui/components/input";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Tabs,
    TabsList,
    TabsTrigger,
} from "@gloo-work-portal/ui/components/tabs";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { useRef, useState } from "react";
import { RenderPasswords } from "./render-passwords";

export function UserPasswordsPage() {
    const [input, setInput] = useState("");
    const [tab, setTab] = useState("all");

    const debouncedInput = useDebounce(input, 250);
    const containerRef = useRef<HTMLDivElement | null>(null);

    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        isError,
        refetch,
    } = useUserPasswords({
        userId: session?.user.id as string,
        search: {
            by: "name",
            value: debouncedInput,
        },
    });

    useInfiniteScroll({
        containerRef,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    });

    if (isError) {
        return <PageError />;
    }

    if (!user) {
        return null;
    }

    // refetch manually on Enter key (to make sure we cover both debounce and user intent)
    function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter") {
            refetch();
        }
    }

    // flatten the pages
    const allPasswords = data?.pages.flatMap((page) => page.passwords);

    return (
        <div ref={containerRef} className="flex-1 overflow-auto p-8 pt-4">
            {/* filters | searchbar */}
            <div className="mb-8 flex w-full items-center justify-between">
                <Tabs value={tab} onValueChange={setTab}>
                    <TabsList>
                        <TabsTrigger value="all">View All</TabsTrigger>
                        <TabsTrigger value="category">
                            View by Category
                        </TabsTrigger>
                    </TabsList>
                </Tabs>

                <div className="flex w-full max-w-80 items-center gap-2">
                    <Search size={20} className="translate-x-10" />
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        className="w-full pl-10"
                        placeholder="Search by name"
                        onKeyDown={handleInputKeyDown}
                    />
                </div>
            </div>

            {isLoading ? (
                <PageLoading />
            ) : (
                <RenderPasswords
                    user={user}
                    data={allPasswords ?? []}
                    tab={tab}
                />
            )}

            {isFetchingNextPage && (
                <div className="flex justify-center py-4 text-sm">
                    <span>Loading more...</span>
                </div>
            )}
        </div>
    );
}
