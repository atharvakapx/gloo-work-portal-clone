import {
    formatToLocalDateString,
    getDateDifferenceInHours,
} from "@gloo-work-portal/utils/date";

export type DurationResult =
    | { ok: true; durationHours: number }
    | { ok: false; reason: string };

// Overnight ranges (end-before-start) are rejected — matches the time-entry
// validator schema, which also rejects them.
export function computeDurationHours(
    date: string | Date,
    startTime: string,
    endTime: string
): DurationResult {
    const dateStr =
        date instanceof Date
            ? formatToLocalDateString(date)
            : date.split("T")[0];
    const [year, month, day] = dateStr.split("-").map(Number);
    const [startHour, startMin] = startTime.split(":").map(Number);
    const [endHour, endMin] = endTime.split(":").map(Number);

    if (
        [year, month, day, startHour, startMin, endHour, endMin].some((n) =>
            Number.isNaN(n)
        )
    ) {
        return { ok: false, reason: "Invalid time format" };
    }

    const startDate = new Date(year, month - 1, day, startHour, startMin);
    const endDate = new Date(year, month - 1, day, endHour, endMin);

    if (endDate <= startDate) {
        return { ok: false, reason: "End time must be after start time" };
    }

    return {
        ok: true,
        durationHours: getDateDifferenceInHours(endDate, startDate),
    };
}
