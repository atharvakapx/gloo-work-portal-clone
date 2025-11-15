export type ApiResponseError = {
    success: false;
    message: string;
    result: null | unknown;
};

export type ApiResponseSuccess<T> = {
    success: true;
    message: string;
    result: T;
};

export type ApiResponse<T> = ApiResponseError | ApiResponseSuccess<T>;

export type Search = {
    by: string;
    value: string;
};

export type Sort = {
    by: string;
    value: "asc" | "desc";
};

export type FilterOperator =
    | "eq"
    | "ne"
    | "gt"
    | "gte"
    | "lt"
    | "lte"
    | "between"
    | "in"
    | "notIn"
    | "like"
    | "ilike";

export type FilterCondition = {
    field: string;
    operator: FilterOperator;
    value: string | number | boolean | (string | number)[];
};

export type Filter = {
    conditions: FilterCondition[];
    logic?: "and" | "or";
};

export type ApiParams = {
    page: number;
    limit: number;
    offset: number;
    search?: Search;
    sort: Sort;
    filter?: Filter;
};

export type ApiPaginationParams = {
    page: number;
    limit: number;
    offset: number;
};

export type ApiPaginationMetadata = {
    totalItemsCount: number;
    currentPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    nextPage: number;
    previousPage: number;
    isFirstPage: boolean;
    isLastPage: boolean;
};
