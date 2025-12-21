import type { EventInput } from "@fullcalendar/core/index.js";
import type { CalendarBusyTime, TimeEntry } from "@gloo-work-portal/api-types";
import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";

// Color mapping for different event types (works in light + dark mode)
// Uses theme colors to match the rest of the app (task-card, task-queue-list patterns)
const EVENT_COLORS = {
    // High Priority - Urgent (primary border and primary/20-30 background)
    highPriority: {
        light: {
            bg: "rgba(253, 45, 125, 0.25)", // primary/25 - subtle background
            border: "#fd2d7d", // primary - matches theme
        },
        dark: {
            bg: "rgba(253, 45, 125, 0.25)", // primary/25 - subtle background
            border: "#fd2d7d", // primary - matches theme
        },
    },
    // Normal Task Assignments - Standard colors
    task: {
        light: {
            bg: "rgba(245, 245, 245, 0.8)", // Normal muted background
            border: "#e5e5e5", // Normal border
        },
        dark: {
            bg: "rgba(38, 38, 38, 0.8)", // Normal muted background
            border: "#404040", // Normal border
        },
    },
    // Response Requests - Orange/Yellow
    responseRequest: {
        light: { bg: "#fef3c7", border: "#f59e0b" },
        dark: { bg: "#78350f", border: "#fbbf24" },
    },
    // Administrative Blocks - Purple
    administrative: {
        light: { bg: "#e9d5ff", border: "#a855f7" },
        dark: { bg: "#581c87", border: "#c084fc" },
    },
    // Away / Leave - Red/Pink
    leave: {
        light: { bg: "#fce7f3", border: "#ec4899" },
        dark: { bg: "#831843", border: "#f472b6" },
    },
    // Default/Meeting - Muted colors (matches card background)
    default: {
        light: {
            bg: "rgba(245, 245, 245, 0.6)", // muted with opacity
            border: "#e5e5e5", // border color
        },
        dark: {
            bg: "rgba(38, 38, 38, 0.6)", // muted with opacity
            border: "#404040", // accent color
        },
    },
    // Busy slots - Light gray
    busy: {
        light: { bg: "#e5e7eb", border: "#d1d5db" },
        dark: { bg: "#4b5563", border: "#6b7280" },
    },
};

function getEventColors(entry: TimeEntry, isDark: boolean = false) {
    const theme = isDark ? "dark" : "light";

    // Check for High Priority first (overrides other colors)
    if (entry.isHighPriority) {
        return EVENT_COLORS.highPriority[theme];
    }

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

        // Use normal foreground colors for all entries
        const textColor = isDarkMode ? "#fafafa" : "#0a0a0a";

        // Only add urgent class for high priority tasks (border accent via CSS)
        const classNames: string[] = [];
        if (entry.isHighPriority) {
            classNames.push("fc-event-urgent"); // Urgent: border-l-destructive border-l-4
        }

        return {
            id: entry.id,
            title: entry.title,
            start,
            end,
            allDay: entry.allDay,
            backgroundColor: colors.bg,
            borderColor: colors.border,
            textColor,
            classNames,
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
