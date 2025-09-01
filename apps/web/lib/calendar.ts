import type { EventInput } from "@fullcalendar/core/index.js";
import type { TimeEntry } from "@gloo-work-portal/api-types";

type FullCalendarEvent = {
    id: string;
    title: string;
    start: string; // ISO string: "YYYY-MM-DDTHH:MM:SS"
    end: string;
    allDay: boolean;
    backgroundColor?: string;
    borderColor?: string;
};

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
        };

        return event;
    });
}
