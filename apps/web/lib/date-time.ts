export function formatMinutesToLabel(minutes: number | null | undefined) {
    if (minutes === null || minutes === undefined) {
        return null;
    }

    const roundedMinutes = Math.round(minutes);

    if (roundedMinutes <= 0) {
        return null;
    }

    const hours = Math.floor(roundedMinutes / 60);
    const remainingMinutes = roundedMinutes % 60;

    if (hours > 0 && remainingMinutes > 0) {
        return `${hours}h ${remainingMinutes}m`;
    }

    if (hours > 0) {
        return `${hours}h`;
    }

    return `${remainingMinutes}m`;
}

export function estimatedHoursToMinutes(
    hoursStr: string | null | undefined
): number | null {
    if (!hoursStr) return null;
    const parsed = parseFloat(hoursStr);
    if (Number.isNaN(parsed)) return null;
    return Math.round(parsed * 60);
}
