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

export type ApiPaginationParams = {
    page: number;
    limit: number;
    offset: number;
};
