"use client";

import { useUserTimeEntries } from "@/hooks/expenses/useUserTimeEntries";
import { transformToFullCalendarEvents } from "@/lib/calendar";
import type { DateSelectArg } from "@fullcalendar/core/index.js";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useState } from "react";
import { CreateTimeEntry } from "./create-time-entry";

export function TimeManagerCalendar({ userId }: { userId: string }) {
    const { data, isLoading, isError } = useUserTimeEntries({ userId });

    const [open, setOpen] = useState(false);
    const [selectedInfo, setSelectedInfo] = useState<DateSelectArg | null>(
        null
    );

    if (isLoading) {
        return <PageLoading />;
    }
    if (isError) {
        return <PageError />;
    }
    if (!data) {
        return null;
    }

    function handleDateSelect(selectInfo: DateSelectArg) {
        setSelectedInfo(selectInfo);
        setOpen(true);
    }

    function onCreateHandler(id: string, title: string) {
        if (!selectedInfo) return;

        const calendarApi = selectedInfo.view.calendar;

        calendarApi.unselect(); // optional: clear selection

        calendarApi.addEvent({
            id,
            title,
            start: selectedInfo.startStr,
            end: selectedInfo.endStr,
            allDay: selectedInfo.allDay,
        });

        setSelectedInfo(null);
    }

    const calendarEvents = transformToFullCalendarEvents(data.entries);

    return (
        <>
            {selectedInfo && (
                <CreateTimeEntry
                    onCreate={onCreateHandler}
                    open={open}
                    setOpen={setOpen}
                    selectInfo={selectedInfo}
                    userId={userId}
                />
            )}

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
                    eventDragStop={(d) => console.log({ d })}
                    initialEvents={calendarEvents}
                    // eventClick={} // to remove entry
                    select={handleDateSelect}
                />
            </div>
        </>
    );
}
