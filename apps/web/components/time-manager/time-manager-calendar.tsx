"use client";

import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import { useState } from "react";
import { CreateTimeEntry } from "./create-time-entry";

let eventGuid = 0;
const todayStr = new Date().toISOString().replace(/T.*$/, "");

export const INITIAL_EVENTS = [
    {
        id: createEventId(),
        title: "All-day event",
        start: todayStr,
    },
    {
        id: createEventId(),
        title: "Timed event",
        start: todayStr + "T12:00:00",
    },
];

export function createEventId() {
    return String(eventGuid++);
}

export function TimeManagerCalendar() {
    const [open, setOpen] = useState(false);

    function handleDateSelect(selectInfo) {
        setOpen(true);

        // let title = prompt("Please enter a new title for yourevent");
        // let calendarApi = selectInfo.view.calendar;

        // calendarApi.unselect(); // clear date selection

        // if (title) {
        //     calendarApi.addEvent({
        //         id: createEventId(),
        //         title,
        //         start: selectInfo.startStr,
        //         end: selectInfo.endStr,
        //         allDay: selectInfo.allDay,
        //     });
        // }
    }

    return (
        <>
            <CreateTimeEntry open={open} setOpen={setOpen} />

            <div className="p-8">
                <FullCalendar
                    plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                    headerToolbar={{
                        left: "prev,next today",
                        center: "title",
                        // right: "dayGridMonth,timeGridWeek,timeGridDay",
                        right: "",
                    }}
                    initialView="timeGridWeek"
                    editable={true}
                    selectable={true}
                    selectMirror={true}
                    dayMaxEvents={true}
                    weekends={true}
                    initialEvents={INITIAL_EVENTS}
                    // eventClick={} // to remove entry
                    select={handleDateSelect}
                />
            </div>
        </>
    );
}
