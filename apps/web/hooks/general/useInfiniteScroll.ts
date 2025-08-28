import { useEffect } from "react";

export function useInfiniteScroll({
    containerRef,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    threshold = 300,
}: {
    containerRef: React.RefObject<HTMLElement | null>;
    hasNextPage: boolean | undefined;
    isFetchingNextPage: boolean;
    fetchNextPage: () => void;
    threshold?: number;
}) {
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        function handleScroll() {
            if (!container) return;

            if (
                container.scrollTop + container.clientHeight >=
                    container.scrollHeight - threshold &&
                hasNextPage &&
                !isFetchingNextPage
            ) {
                fetchNextPage();
            }
        }

        container.addEventListener("scroll", handleScroll);
        return () => container.removeEventListener("scroll", handleScroll);
    }, [
        containerRef,
        hasNextPage,
        isFetchingNextPage,
        fetchNextPage,
        threshold,
    ]);
}
