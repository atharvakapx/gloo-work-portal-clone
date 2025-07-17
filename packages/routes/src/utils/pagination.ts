import type {
    ApiPaginationMetadata,
    ApiPaginationParams,
} from "@gloo-work-portal/types/api";

export function getPaginationMetadata({
    paginationParams,
    totalItemsCount,
}: {
    paginationParams: ApiPaginationParams;
    totalItemsCount: number;
}) {
    const totalPages = Math.ceil(totalItemsCount / paginationParams.limit);
    const currentPage = paginationParams.page;

    return {
        totalItemsCount,
        currentPage,
        hasNextPage: currentPage < totalPages,
        hasPreviousPage: currentPage > 1,
        nextPage: currentPage + 1,
        previousPage: currentPage - 1,
        isFirstPage: currentPage === 1,
        isLastPage: currentPage === totalPages,
    } satisfies ApiPaginationMetadata;
}
