"use client";

import { useRouter, useSearchParams } from "next/navigation";

// Helper hook for updating sorting in URL
export function useSortHeader(columnKey: string) {
    const router = useRouter();
    const searchParams = useSearchParams();

    const currentBy = searchParams.get("sortBy");
    const currentOrder = searchParams.get("sortOrder");

    function toggleSort() {
        let nextOrder: "asc" | "desc";

        // If sorting a different column → start with ascending
        if (currentBy !== columnKey) {
            nextOrder = "asc";
        }
        // Toggle between asc <-> desc
        else {
            nextOrder = currentOrder === "asc" ? "desc" : "asc";
        }

        const newParams = new URLSearchParams(searchParams);
        newParams.set("sortBy", columnKey);
        newParams.set("sortOrder", nextOrder);

        // 🧹 Remove the 'page' param when changing sort
        newParams.delete("page");

        router.push(`?${newParams.toString()}`);
    }

    const isActive = currentBy === columnKey;

    return { toggleSort, isActive, currentOrder };
}
