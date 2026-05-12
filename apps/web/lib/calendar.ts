import type { EventInput } from "@fullcalendar/core/index.js";
import type {
    CalendarBusyTime,
    TimeEntry,
    Task,
} from "@gloo-work-portal/api-types";
import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";

/**
 * A time entry is "delegated" when its creator is not the user it's assigned
 * to — i.e. an admin created it on behalf of someone else via impersonation.
 */
export function isDelegatedTimeEntry(entry: TimeEntry): boolean {
    return entry.createdBy.id !== entry.user.id;
}

/**
 * A task is "delegated" when its creator is not one of its assignees —
 * i.e. someone assigned the task to other people without being assigned
 * to it themselves.
 */
export function isDelegatedTask(task: Task): boolean {
    return (
        !!task.createdBy?.id &&
        !!task.assignees?.length &&
        !task.assignees.some((a) => a.id === task.createdBy.id)
    );
}

// Category-based color mapping for time entries
// Uses CSS custom properties defined in globals.css for theme consistency
const CATEGORY_COLORS = {
    projects: {
        light: {
            bg: "var(--tm-projects-bg)",
            border: "var(--tm-projects)",
            bgFallback: "rgba(59, 130, 246, 0.15)",
            borderFallback: "#3b82f6",
        },
        dark: {
            bg: "var(--tm-projects-bg)",
            border: "var(--tm-projects)",
            bgFallback: "rgba(59, 130, 246, 0.25)",
            borderFallback: "#60a5fa",
        },
    },
    retainers: {
        light: {
            bg: "var(--tm-retainers-bg)",
            border: "var(--tm-retainers)",
            bgFallback: "rgba(16, 185, 129, 0.15)",
            borderFallback: "#10b981",
        },
        dark: {
            bg: "var(--tm-retainers-bg)",
            border: "var(--tm-retainers)",
            bgFallback: "rgba(16, 185, 129, 0.25)",
            borderFallback: "#34d399",
        },
    },
    pitch: {
        light: {
            bg: "var(--tm-pitch-bg)",
            border: "var(--tm-pitch)",
            bgFallback: "rgba(245, 158, 11, 0.15)",
            borderFallback: "#f59e0b",
        },
        dark: {
            bg: "var(--tm-pitch-bg)",
            border: "var(--tm-pitch)",
            bgFallback: "rgba(245, 158, 11, 0.25)",
            borderFallback: "#fbbf24",
        },
    },
    administrative: {
        light: {
            bg: "var(--tm-administrative-bg)",
            border: "var(--tm-administrative)",
            bgFallback: "rgba(139, 92, 246, 0.15)",
            borderFallback: "#8b5cf6",
        },
        dark: {
            bg: "var(--tm-administrative-bg)",
            border: "var(--tm-administrative)",
            bgFallback: "rgba(139, 92, 246, 0.25)",
            borderFallback: "#a78bfa",
        },
    },
    leave: {
        light: {
            bg: "var(--tm-leave-bg)",
            border: "var(--tm-leave)",
            bgFallback: "rgba(236, 72, 153, 0.15)",
            borderFallback: "#ec4899",
        },
        dark: {
            bg: "var(--tm-leave-bg)",
            border: "var(--tm-leave)",
            bgFallback: "rgba(236, 72, 153, 0.25)",
            borderFallback: "#f472b6",
        },
    },
    standby: {
        light: {
            bg: "var(--tm-standby-bg)",
            border: "var(--tm-standby)",
            bgFallback: "rgba(55, 65, 81, 0.15)",
            borderFallback: "#374151",
        },
        dark: {
            bg: "var(--tm-standby-bg)",
            border: "var(--tm-standby)",
            bgFallback: "rgba(75, 85, 99, 0.25)",
            borderFallback: "#6b7280",
        },
    },
    busy: {
        light: {
            bg: "var(--tm-busy-bg)",
            border: "var(--tm-busy)",
            bgFallback: "rgba(107, 114, 128, 0.15)",
            borderFallback: "#6b7280",
        },
        dark: {
            bg: "var(--tm-busy-bg)",
            border: "var(--tm-busy)",
            bgFallback: "rgba(107, 114, 128, 0.25)",
            borderFallback: "#9ca3af",
        },
    },
    // High priority override - bright red, clearly distinct from all other categories
    highPriority: {
        light: {
            bg: "rgba(220, 38, 38, 0.15)",
            border: "#dc2626",
            bgFallback: "rgba(220, 38, 38, 0.15)",
            borderFallback: "#dc2626",
        },
        dark: {
            bg: "rgba(248, 113, 113, 0.20)",
            border: "#f87171",
            bgFallback: "rgba(248, 113, 113, 0.20)",
            borderFallback: "#f87171",
        },
    },
};

function getEventColors(entry: TimeEntry, isDark: boolean = false) {
    const theme = isDark ? "dark" : "light";

    // Check for High Priority first (overrides other colors)
    if (entry.isHighPriority) {
        const colors = CATEGORY_COLORS.highPriority[theme];
        return { bg: colors.bgFallback, border: colors.borderFallback };
    }

    // Check for Leave type
    if (entry.type === TIME_ENTRY_TYPES.LEAVE) {
        const colors = CATEGORY_COLORS.leave[theme];
        return { bg: colors.bgFallback, border: colors.borderFallback };
    }

    // Check for Administrative category
    if (entry.category === TIME_ENTRY_CATEGORIES.ADMINISTRATIVE) {
        const colors = CATEGORY_COLORS.administrative[theme];
        return { bg: colors.bgFallback, border: colors.borderFallback };
    }

    // Category-based colors
    switch (entry.category) {
        case TIME_ENTRY_CATEGORIES.PROJECTS: {
            const colors = CATEGORY_COLORS.projects[theme];
            return { bg: colors.bgFallback, border: colors.borderFallback };
        }
        case TIME_ENTRY_CATEGORIES.RETAINERS: {
            const colors = CATEGORY_COLORS.retainers[theme];
            return { bg: colors.bgFallback, border: colors.borderFallback };
        }
        case TIME_ENTRY_CATEGORIES.PITCH: {
            const colors = CATEGORY_COLORS.pitch[theme];
            return { bg: colors.bgFallback, border: colors.borderFallback };
        }
        case TIME_ENTRY_CATEGORIES.STANDBY: {
            const colors = CATEGORY_COLORS.standby[theme];
            return { bg: colors.bgFallback, border: colors.borderFallback };
        }
        default: {
            // Default to projects color
            const colors = CATEGORY_COLORS.projects[theme];
            return { bg: colors.bgFallback, border: colors.borderFallback };
        }
    }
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

        const baseTitle = entry.isHighPriority
            ? `URGENT: ${entry.title}`
            : entry.title;
        const displayTitle = isDelegatedTimeEntry(entry)
            ? `${baseTitle} · by ${entry.createdBy.name}`
            : baseTitle;

        return {
            id: entry.id,
            title: displayTitle,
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
                category: entry.category,
                googleSyncStatus: entry.googleSyncStatus ?? null,
            },
        };
    });

    const theme = isDarkMode ? "dark" : "light";
    const busyColors = CATEGORY_COLORS.busy[theme];

    // De-duplicate Google freeBusy slots that line up with our own time entries.
    // Once two-way sync is on, our entries are mirrored as Google events, so
    // freeBusy reports them as busy time — without this filter the user sees
    // every synced entry twice (once as the entry, once as a "Busy" overlay).
    // We keep slots that DON'T overlap any local entry — those are foreign
    // Google events the user added directly, which we still want to surface.
    const entryRanges = entries
        .filter((e) => !!e.startTime && !!e.endTime && !e.allDay)
        .map((e) => ({
            startMs: new Date(`${e.date}T${e.startTime}`).getTime(),
            endMs: new Date(`${e.date}T${e.endTime}`).getTime(),
        }));

    const slotOverlapsAnyEntry = (slotStart: string, slotEnd: string) => {
        const sStart = new Date(slotStart).getTime();
        const sEnd = new Date(slotEnd).getTime();
        if (!isFinite(sStart) || !isFinite(sEnd)) return false;
        return entryRanges.some(
            ({ startMs, endMs }) => sStart < endMs && sEnd > startMs
        );
    };

    const busyEvents: EventInput[] = busySlots
        .filter((slot) => !slotOverlapsAnyEntry(slot.start, slot.end))
        .map((slot, idx) => {
            return {
                id: `busy-${idx}`,
                title: "Busy",
                start: slot.start,
                end: slot.end,
                editable: false,
                overlap: false,
                display: "auto",
                backgroundColor: busyColors.bgFallback,
                borderColor: busyColors.borderFallback,
                extendedProps: {
                    type: "busy-slot",
                },
            };
        });

    return [...entryEvents, ...busyEvents];
}

// Export category colors for use in other components (legend, cards, etc.)
export const TIME_MANAGER_COLORS = CATEGORY_COLORS;
