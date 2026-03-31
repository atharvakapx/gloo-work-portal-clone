import mime from "mime";
import { ulid } from "ulid";

export { tryCatch, getErrorMessage } from "./try-catch";
export { normalize, isEqual } from "./normalize";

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
