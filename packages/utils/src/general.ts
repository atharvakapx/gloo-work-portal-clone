import mime from "mime";
import { ulid } from "ulid";
import { toUTCDateOnlyISOString } from "./date";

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

export function formatNumber(
    value: number | string,
    decimal = true,
    decimalPlaces = 2
): string {
    return new Intl.NumberFormat("en-US", {
        minimumFractionDigits: decimal ? decimalPlaces : 0,
        maximumFractionDigits: decimal ? decimalPlaces : 0,
    }).format(Number(value));
}

export function generatePassword(length: number = 12): string {
    const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const lower = "abcdefghijklmnopqrstuvwxyz";
    const numbers = "0123456789";
    const symbols = "!@#$%^&*()_+-=[]{}|;:,.<>?";

    const all = upper + lower + numbers + symbols;

    let password = "";
    password += upper[Math.floor(Math.random() * upper.length)];
    password += lower[Math.floor(Math.random() * lower.length)];
    password += numbers[Math.floor(Math.random() * numbers.length)];
    password += symbols[Math.floor(Math.random() * symbols.length)];

    for (let i = 4; i < length; i++) {
        password += all[Math.floor(Math.random() * all.length)];
    }

    return password
        .split("")
        .sort(() => 0.5 - Math.random())
        .join("");
}

export function downloadFile(url: string, filename?: string) {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename || "download";
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

export function normalize(val: unknown): string | number | null {
    if (val === undefined || val === null || val === "") return null;

    // Handle string numbers like "100.00"
    if (typeof val === "string") {
        const num = Number(val.trim());
        return isNaN(num) ? val.trim() : num;
    }

    if (typeof val === "number") {
        // Round to 2 decimals to avoid float precision issues
        return Number(val.toFixed(2));
    }

    if (val instanceof Date) {
        return toUTCDateOnlyISOString(val);
    }

    return null;
}

export function isEqual(a: unknown, b: unknown): boolean {
    const normA = normalize(a);
    const normB = normalize(b);

    return normA === normB;
}
