import { useEffect } from "react";
import { useInView } from "react-intersection-observer";

export function useInfiniteScrollTrigger({
    fetchNextPage,
    rootMargin = "100px",
    threshold = 0,
}: {
    fetchNextPage: () => void;
    rootMargin?: string;
    threshold?: number;
}) {
    const { ref, inView } = useInView({
        threshold,
        rootMargin,
    });

    useEffect(() => {
        if (inView) {
            fetchNextPage();
        }
    }, [fetchNextPage, inView]);

    return { ref, inView };
}
