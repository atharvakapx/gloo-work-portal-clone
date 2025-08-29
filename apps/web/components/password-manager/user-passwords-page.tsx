"use client";

import { useInfiniteScrollTrigger } from "@/hooks/general/useInfiniteScrollTrigger";
import { useUserPasswords } from "@/hooks/passwords/useUserPasswords";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { RenderPasswords } from "./render-passwords";

export function UserPasswordsPage({
    searchInput,
    selectedTab,
}: {
    searchInput: string;
    selectedTab: string;
}) {
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        isError,
    } = useUserPasswords({
        userId: session?.user.id as string,
        search: {
            by: "name",
            value: searchInput,
        },
    });

    const { ref } = useInfiniteScrollTrigger({
        fetchNextPage,
    });

    if (isError) {
        return <PageError />;
    }

    if (!user) {
        return null;
    }

    // flatten the pages and deduplicate by password id
    const allPasswords = data?.pages
        .flatMap((page) => page.passwords)
        .reduce(
            (unique, password) => {
                if (!unique.find((p) => p.id === password.id)) {
                    unique.push(password);
                }
                return unique;
            },
            [] as (typeof data.pages)[0]["passwords"]
        );

    return (
        <div className="p-8">
            {isLoading ? (
                <PageLoading />
            ) : (
                <RenderPasswords
                    user={user}
                    data={allPasswords ?? []}
                    tab={selectedTab}
                />
            )}

            {hasNextPage && (
                <div className="flex justify-center py-4">
                    <button
                        ref={ref}
                        onClick={() => fetchNextPage()}
                        disabled={!hasNextPage || isFetchingNextPage}
                        className="px-4 py-2 text-sm text-gray-400 disabled:opacity-50"
                    >
                        {isFetchingNextPage ? "Loading more..." : "Load More"}
                    </button>
                </div>
            )}
        </div>
    );
}
