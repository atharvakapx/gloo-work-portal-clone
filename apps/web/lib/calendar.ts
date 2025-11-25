import type { EventInput } from "@fullcalendar/core/index.js";
import type { CalendarBusyTime, TimeEntry } from "@gloo-work-portal/api-types";

export function transformToFullCalendarEvents(
    entries: TimeEntry[],
    busySlots: CalendarBusyTime[]
) {
    const entryEvents: EventInput[] = entries.map((entry) => {
        const start = `${entry.date}T${entry.startTime}`;
        const end = `${entry.date}T${entry.endTime}`;

        return {
            id: entry.id,
            title: entry.title,
            start,
            end,
            allDay: entry.allDay,
            backgroundColor: entry.isHighPriority ? "#ffcccc" : "#ccccff",
            borderColor: entry.isHighPriority ? "#ff0000" : "#ccccff",
            extendedProps: {
                type: "time-entry",
                timeEntry: entry,
            },
        };
    });

    const busyEvents: EventInput[] = busySlots.map((slot, idx) => {
        return {
            id: `busy-${idx}`,
            title: "Busy",
            start: slot.start,
            end: slot.end,
            editable: false, // Cannot drag
            overlap: false,
            display: "auto",
            backgroundColor: "#ccccff",
            borderColor: "#ccccff",
            extendedProps: {
                type: "busy-slot",
            },
        };
    });

    return [...entryEvents, ...busyEvents];
}
