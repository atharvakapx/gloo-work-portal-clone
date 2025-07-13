import { DEFAULT_API_PAGINATION_LIMIT } from "@gloo-work-portal/constants/api";
import type {
    ApiPaginationParams,
    ApiResponseError,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type { HonoRequest } from "hono";
import { ZodError, type ZodType } from "zod";
import { getErrorMessage, tryCatch } from "./general";

export function getSuccessApiResponse<T>(
    result: T,
    message: string
): ApiResponseSuccess<T> {
    return { success: true, message, result } satisfies ApiResponseSuccess<T>;
}

export function getErrorApiResponse(
    error: Error | ZodError | string,
    result: unknown | null = null
) {
    let message: string;

    if (error instanceof ZodError) {
        message = error.issues[0]?.message ?? "Invalid request";
    } else if (error instanceof Error) {
        message = getErrorMessage(error);
    } else {
        message = error;
    }

    return { success: false, message, result } satisfies ApiResponseError;
}

export async function validateReqBody<T>(
    req: HonoRequest,
    validatorType: ZodType<T, object>
) {
    const [body] = await tryCatch(req.json());

    const validationResult = validatorType.safeParse(body);

    if (!validationResult.success) {
        return { data: null, error: validationResult.error };
    }

    return { data: validationResult.data as T, error: null };
}

export function getPaginationParams(req: HonoRequest): ApiPaginationParams {
    const { page, limit } = req.query();

    return {
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : DEFAULT_API_PAGINATION_LIMIT,
        offset:
            (page ? parseInt(page) : 1 - 1) *
            (limit ? parseInt(limit) : DEFAULT_API_PAGINATION_LIMIT),
    };
}
