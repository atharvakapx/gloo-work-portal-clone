import {
    addDays,
    differenceInCalendarDays,
    differenceInMilliseconds,
    isValid,
    parseISO,
} from "date-fns";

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

export function formatDate(rawDate: Date | number | string, withTime = false) {
    const date = new Date(rawDate);

    return new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        ...(withTime && {
            hour: "numeric",
            minute: "numeric",
        }),
    }).format(date);
}

export function formatDateShort(rawDate: Date | number | string) {
    const date = new Date(rawDate);

    return new Intl.DateTimeFormat("en-US", {
        year: "2-digit",
        month: "short",
        day: "numeric",
    }).format(date);
}

export function toUTCDateOnlyISOString(date: Date): string {
    return new Date(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
    ).toISOString();
}

export function getDateDifference(
    laterDate: string | number | Date,
    earlierDate: string | number | Date
) {
    return differenceInCalendarDays(laterDate, earlierDate);
}

export function getDateDifferenceInHours(
    laterTime: string | number | Date,
    earlierTime: string | number | Date
): number {
    const ms = differenceInMilliseconds(
        new Date(laterTime),
        new Date(earlierTime)
    );

    const hours = ms / (1000 * 60 * 60);
    return Math.round(hours * 100) / 100; // Round to 2 decimal places
}

export function formatTime(date: Date): string {
    return date.toTimeString().split(" ")[0]; // "HH:MM:SS"
}

export function formatDateOnly(date: Date): string {
    return date.toISOString().split("T")[0]; // "YYYY-MM-DD"
}

export function formatDateWithTZ(
    rawDate: Date | string | number,
    timeZone: string = "UTC",
    options?: Intl.DateTimeFormatOptions
) {
    const date = new Date(rawDate);

    return new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone, // Use provided timezone
        ...options,
    }).format(date);
}

export function formatToLocalDateString(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, "0");
    const day = `${date.getDate()}`.padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function normalizeToLocalDateInputString(dateStr: string): string {
    return dateStr.split("T")[0]; // Avoids constructing a Date object
}

export function formatTimeAgo(date: Date | string): string {
    const now = new Date();
    const dateObj = new Date(date);

    const diffInMilliseconds = now.getTime() - dateObj.getTime();
    const diffInSeconds = Math.floor(diffInMilliseconds / 1000);

    // Handle future dates
    if (diffInSeconds < 0) {
        return "just now";
    }

    if (diffInSeconds < 60) {
        return "just now";
    }

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
        return `${diffInMinutes}m ago`;
    }

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
        return `${diffInHours}h ago`;
    }

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) {
        return `${diffInDays}d ago`;
    }

    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) {
        return `${diffInWeeks}w ago`;
    }

    const diffInMonths = Math.floor(diffInDays / 30);
    if (diffInMonths < 12) {
        return `${diffInMonths}mo ago`;
    }

    const diffInYears = Math.floor(diffInDays / 365);
    return `${diffInYears}y ago`;
}
