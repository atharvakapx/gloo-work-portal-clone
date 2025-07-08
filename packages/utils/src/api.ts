import type {
    ApiResponseError,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type { Type } from "arktype";
import { ArkErrors } from "arktype";
import type { HonoRequest } from "hono";
import { getErrorMessage, tryCatch } from "./general.js";

export function getSuccessApiResponse<T>(
    result: T,
    message: string
): ApiResponseSuccess<T> {
    return { success: true, message, result } satisfies ApiResponseSuccess<T>;
}

export function getErrorApiResponse(
    error: Error | ArkErrors | string,
    result: unknown | null = null
) {
    let message: string;

    if (error instanceof ArkErrors) {
        message = error.summary;
    } else if (error instanceof Error) {
        message = getErrorMessage(error);
    } else {
        message = error;
    }

    return { success: false, message, result } satisfies ApiResponseError;
}

export async function validateReqBody<T>(
    req: HonoRequest,
    validatorType: Type<T, object>
) {
    const [body] = await tryCatch(req.json());

    const validationResult = validatorType(body);

    if (validationResult instanceof ArkErrors) {
        return { data: null, error: validationResult };
    }

    return { data: validationResult as T, error: null };
}
