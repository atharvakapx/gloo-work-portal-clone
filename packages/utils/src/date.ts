import { addDays, isValid, parseISO } from "date-fns";

export function constructDateFromISOString(date: string) {
    return parseISO(date);
}

export function isValidDate(date: Date) {
    return isValid(date);
}

export function getNextMonday(date: Date) {
    const day = date.getDay();
    const daysUntilNextMonday = (8 - day) % 7 || 7;
    return addDays(date, daysUntilNextMonday);
}

export function formatDate(date: Date | number) {
    return new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    }).format(date);
}

export function toUTCDateOnlyISOString(date: Date): string {
    return new Date(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
    ).toISOString();
}
