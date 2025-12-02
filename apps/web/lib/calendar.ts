import type { EventInput } from "@fullcalendar/core/index.js";
import type { CalendarBusyTime, TimeEntry } from "@gloo-work-portal/api-types";
import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";

// Color mapping for different event types (works in light + dark mode)
const EVENT_COLORS = {
    // Response Requests - Orange/Yellow
    responseRequest: {
        light: { bg: "#fef3c7", border: "#f59e0b" }, // amber-100, amber-500
        dark: { bg: "#78350f", border: "#fbbf24" }, // amber-900, amber-400
    },
    // Task Assignments - Blue
    task: {
        light: { bg: "#dbeafe", border: "#3b82f6" }, // blue-100, blue-500
        dark: { bg: "#1e3a8a", border: "#60a5fa" }, // blue-900, blue-400
    },
    // Administrative Blocks - Purple
    administrative: {
        light: { bg: "#e9d5ff", border: "#a855f7" }, // purple-100, purple-500
        dark: { bg: "#581c87", border: "#c084fc" }, // purple-900, purple-400
    },
    // Away / Leave - Red/Pink
    leave: {
        light: { bg: "#fce7f3", border: "#ec4899" }, // pink-100, pink-500
        dark: { bg: "#831843", border: "#f472b6" }, // pink-900, pink-400
    },
    // Default/Meeting - Gray
    default: {
        light: { bg: "#f3f4f6", border: "#6b7280" }, // gray-100, gray-500
        dark: { bg: "#374151", border: "#9ca3af" }, // gray-700, gray-400
    },
    // Busy slots - Light gray
    busy: {
        light: { bg: "#e5e7eb", border: "#d1d5db" }, // gray-200, gray-300
        dark: { bg: "#4b5563", border: "#6b7280" }, // gray-600, gray-500
    },
};

function getEventColors(entry: TimeEntry, isDark: boolean = false) {
    const theme = isDark ? "dark" : "light";

    // Check for Leave type
    if (entry.type === TIME_ENTRY_TYPES.LEAVE) {
        return EVENT_COLORS.leave[theme];
    }

    // Check for Task type
    if (entry.type === TIME_ENTRY_TYPES.TASK) {
        return EVENT_COLORS.task[theme];
    }

    // Check for Administrative category
    if (entry.category === TIME_ENTRY_CATEGORIES.ADMINISTRATIVE) {
        return EVENT_COLORS.administrative[theme];
    }

    // Check for Meeting type (could be administrative)
    if (entry.type === TIME_ENTRY_TYPES.MEETING) {
        return EVENT_COLORS.administrative[theme];
    }

    // Default
    return EVENT_COLORS.default[theme];
}

export function transformToFullCalendarEvents(
    entries: TimeEntry[],
    busySlots: CalendarBusyTime[],
    isDarkMode: boolean = false
) {
    const entryEvents: EventInput[] = entries.map((entry) => {
        const start = `${entry.date}T${entry.startTime}`;
        const end = `${entry.date}T${entry.endTime}`;
        const colors = getEventColors(entry, isDarkMode);

        return {
            id: entry.id,
            title: entry.title,
            start,
            end,
            allDay: entry.allDay,
            backgroundColor: colors.bg,
            borderColor: colors.border,
            textColor: isDarkMode ? "#fafafa" : "#0a0a0a",
            extendedProps: {
                type: "time-entry",
                timeEntry: entry,
            },
        };
    });

    const busyColors = EVENT_COLORS.busy[isDarkMode ? "dark" : "light"];
    const busyEvents: EventInput[] = busySlots.map((slot, idx) => {
        return {
            id: `busy-${idx}`,
            title: "Busy",
            start: slot.start,
            end: slot.end,
            editable: false,
            overlap: false,
            display: "auto",
            backgroundColor: busyColors.bg,
            borderColor: busyColors.border,
            extendedProps: {
                type: "busy-slot",
            },
        };
    });

    return [...entryEvents, ...busyEvents];
}
