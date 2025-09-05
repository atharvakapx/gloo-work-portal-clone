import type { EventInput } from "@fullcalendar/core/index.js";
import type { TimeEntry } from "@gloo-work-portal/api-types";

export function transformToFullCalendarEvents(data: TimeEntry[]) {
    return data.map((entry) => {
        const start = `${entry.date}T${entry.startTime}`;
        const end = `${entry.date}T${entry.endTime}`;

        const event: EventInput = {
            id: entry.id,
            title: entry.title,
            start,
            end,
            allDay: entry.allDay,
            backgroundColor: entry.isHighPriority ? "#ffcccc" : "#ccccff",
            borderColor: entry.isHighPriority ? "#ff0000" : "#ccccff",

            extendedProps: {
                timeEntry: entry, // attach full TimeEntry object
            },
        };

        return event;
    });
}
