"use client";

import type { ApiPaginationMetadata } from "@gloo-work-portal/types/api";
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@gloo-work-portal/ui/components/pagination";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { useRouter, useSearchParams } from "next/navigation";

const LIMIT_OPTIONS = ["20", "40", "60", "80", "100"];

interface PaginationControlsProps {
    data: ApiPaginationMetadata;
    limit?: string;
}

export function PaginationControls({
    data,
    limit = "20",
}: PaginationControlsProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const currentPage = data.currentPage;
    const totalItems = data.totalItemsCount;
    const totalPages = Math.ceil(totalItems / Number(limit));

    const goToPage = (page: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("page", page.toString());
        params.set("limit", limit);
        router.push(`?${params.toString()}`);
    };

    const changeLimit = (newLimit: string) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("limit", newLimit);
        params.set("page", "1"); // Reset to first page when limit changes
        router.push(`?${params.toString()}`);
    };

    const generatePageNumbers = () => {
        const pages: number[] = [];

        // Show all pages if total is small
        if (totalPages <= 5) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
            return pages;
        }

        // Otherwise, build smart pagination: [1, ..., current-1, current, current+1, ..., last]
        pages.push(1);

        if (currentPage > 3) {
            pages.push(-1); // Ellipsis
        }

        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        if (currentPage < totalPages - 2) {
            pages.push(-1); // Ellipsis
        }

        pages.push(totalPages);

        return pages;
    };

    return (
        <div className="flex items-center justify-between gap-8">
            {/* pagination */}
            <Pagination>
                <PaginationContent>
                    <PaginationItem>
                        <PaginationPrevious
                            href="#"
                            onClick={(e) => {
                                e.preventDefault();
                                if (data.hasPreviousPage) {
                                    goToPage(data.previousPage);
                                }
                            }}
                            className={
                                !data.hasPreviousPage
                                    ? "pointer-events-none opacity-50"
                                    : ""
                            }
                        />
                    </PaginationItem>

                    {generatePageNumbers().map((page, index) => (
                        <PaginationItem key={index}>
                            {page === -1 ? (
                                <PaginationEllipsis />
                            ) : (
                                <PaginationLink
                                    href="#"
                                    isActive={page === currentPage}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        if (page !== currentPage) {
                                            goToPage(page);
                                        }
                                    }}
                                >
                                    {page}
                                </PaginationLink>
                            )}
                        </PaginationItem>
                    ))}

                    <PaginationItem>
                        <PaginationNext
                            href="#"
                            onClick={(e) => {
                                e.preventDefault();
                                if (data.hasNextPage) {
                                    goToPage(data.nextPage);
                                }
                            }}
                            className={
                                !data.hasNextPage
                                    ? "pointer-events-none opacity-50"
                                    : ""
                            }
                        />
                    </PaginationItem>
                </PaginationContent>
            </Pagination>

            {/* limits */}
            <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-sm">
                    Rows per page:
                </span>
                <Select defaultValue={limit} onValueChange={changeLimit}>
                    <SelectTrigger className="w-[80px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {LIMIT_OPTIONS.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                                {opt}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    );
}
