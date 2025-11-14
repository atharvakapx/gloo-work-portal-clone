import { DEFAULT_API_PAGINATION_LIMIT } from "@gloo-work-portal/constants/api";
import type {
    ApiPaginationParams,
    ApiParams,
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

export function getRequestParams(req: HonoRequest): ApiParams {
    const query = req.query();

    const page = query["page"] ? parseInt(query["page"]) : 1;
    const limit = query["limit"]
        ? parseInt(query["limit"])
        : DEFAULT_API_PAGINATION_LIMIT;
    const offset = (page - 1) * limit;

    // Extract search params
    const searchBy = query["search.by"];
    const searchValue = query["search.value"];
    const search =
        searchBy && searchValue
            ? { by: searchBy, value: searchValue }
            : undefined;

    // Extract sort params (with defaults)
    const sortBy = query["sort.by"] || "createdAt";
    const sortValue = query["sort.value"];
    const sort: ApiParams["sort"] = {
        by: sortBy,
        value: sortValue === "asc" || sortValue === "desc" ? sortValue : "desc",
    };

    // Extract filter params (JSON encoded)
    let filter: ApiParams["filter"];
    const filterParam = query["filter"];
    if (filterParam) {
        try {
            const parsed = JSON.parse(filterParam);
            // Validate the structure
            if (
                parsed &&
                typeof parsed === "object" &&
                Array.isArray(parsed.conditions) &&
                parsed.conditions.every(
                    (c: unknown) =>
                        typeof c === "object" &&
                        c !== null &&
                        "field" in c &&
                        "operator" in c &&
                        "value" in c
                )
            ) {
                filter = parsed;
            }
        } catch {
            // Invalid JSON, ignore filter
            filter = undefined;
        }
    }

    return {
        page,
        limit,
        offset,
        search,
        sort,
        filter,
    };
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
