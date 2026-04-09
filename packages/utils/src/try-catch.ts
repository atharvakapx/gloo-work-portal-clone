export async function tryCatch<T, E = Error>(promise: T | Promise<T>) {
    try {
        const data = await promise;
        return [data, null] as const;
    } catch (error) {
        console.error("Error in tryCatch: ", error);
        return [null, error as E] as const;
    }
}

export function getErrorMessage(
    error: unknown,
    fallbackMessage: string = "An unknown error occurred!"
) {
    if (error && typeof error === "object" && "response" in error) {
        const axiosError = error as {
            response?: {
                data?: {
                    message?: string;
                };
            };
            message?: string;
        };

        if (
            axiosError.response?.data?.message &&
            typeof axiosError.response.data.message === "string"
        ) {
            return axiosError.response.data.message;
        }
    }

    if (error instanceof Error) {
        return error.message;
    }

    return fallbackMessage;
}
