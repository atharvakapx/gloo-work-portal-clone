import mime from "mime";
import { ulid } from "ulid";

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
    return error instanceof Error ? error.message : fallbackMessage;
}

export function generateUniqueId() {
    return ulid().toLowerCase();
}

export function getFileExtension(fileType: string) {
    return mime.getExtension(fileType);
}

export function formatNumber(value: number | string, decimal = true): string {
    return new Intl.NumberFormat("en-US", {
        minimumFractionDigits: decimal ? 2 : 0,
        maximumFractionDigits: decimal ? 2 : 0,
    }).format(Number(value));
}
