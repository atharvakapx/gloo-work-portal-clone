import { toUTCDateOnlyISOString } from "./date";

export function normalize(val: unknown): string | number | null {
    if (val === undefined || val === null || val === "") return null;

    if (typeof val === "string") {
        const num = Number(val.trim());
        return isNaN(num) ? val.trim() : num;
    }

    if (typeof val === "number") {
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
