"use client";

import { useUpdateTimeEntry } from "@/hooks/time-entry/useUpdateTimeEntry";
import { useUserTimeEntries } from "@/hooks/users/useUserTimeEntries";
import { transformToFullCalendarEvents } from "@/lib/calendar";
import type {
    DateSelectArg,
    EventClickArg,
    EventDropArg,
    EventSourceInput,
} from "@fullcalendar/core/index.js";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin, {
    type EventResizeDoneArg,
} from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import type { TimeEntry } from "@gloo-work-portal/api-types";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import {
    formatTime,
    formatToLocalDateString,
    getDateDifferenceInHours,
} from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import type { UpdateTimeEntrySchema } from "@gloo-work-portal/validators/time-entry";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { CreateTimeEntry } from "./create-time-entry";
import { UpdateTimeEntry } from "./update-time-entry";

export function TimeManagerCalendar({ userId }: { userId: string }) {
    const { data, isLoading, isError } = useUserTimeEntries({ userId });
    const { mutateAsync } = useUpdateTimeEntry();
    const calendarRef = useRef<FullCalendar | null>(null);
    const { theme, resolvedTheme } = useTheme();
    const isDarkMode = resolvedTheme === "dark" || theme === "dark";

    const [open, setOpen] = useState(false);
    const [clickedEvent, setClickedEvent] = useState<null | TimeEntry>(null);
    const [viewModalOpen, setViewModalOpen] = useState(false);

    const [selectedInfo, setSelectedInfo] = useState<DateSelectArg | null>(
        null
    );

    const calendarEvents = transformToFullCalendarEvents(
        data?.entries ?? [],
        data?.calendarBusySlots ?? [],
        isDarkMode
    );

    useEffect(() => {
        if (!calendarRef.current) return;

        const calendarApi = calendarRef.current.getApi();

        calendarApi.removeAllEvents(); // clear old events
        calendarApi.addEventSource(calendarEvents as EventSourceInput); // add new ones
    }, [calendarEvents]);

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

    async function updateTimeEntryFromEvent(
        event: { start: Date | null; end: Date | null; allDay?: boolean },
        timeEntry: TimeEntry
    ) {
        const toast = new ToastNotification("update-time-entry");

        let timeDiffInHours = undefined;

        if (event.end && event.start) {
            timeDiffInHours = getDateDifferenceInHours(event.end, event.start);
        }

        try {
            const payload: Partial<UpdateTimeEntrySchema> & { id: string } = {
                id: timeEntry.id,
                ...(event.start && {
                    startTime: formatTime(event.start),
                    date: new Date(formatToLocalDateString(event.start)),
                }),
                ...(event.end && { endTime: formatTime(event.end) }),
                allDay: event?.allDay,
                durationInHours: timeDiffInHours,
            };

            toast.loading("Updating time entry");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Time Entry updated successfully!");
        } catch (error) {
            toast.error("Failed to update time entry", {
                description: getErrorMessage(error),
            });
        }
    }

    async function eventDropHandler(info: EventDropArg) {
        const { event } = info;
        const timeEntry = event.extendedProps.timeEntry as TimeEntry;
        await updateTimeEntryFromEvent(event, timeEntry);
    }

    async function eventResizeHandler(info: EventResizeDoneArg) {
        const { event } = info;
        const timeEntry = event.extendedProps.timeEntry as TimeEntry;
        await updateTimeEntryFromEvent(event, timeEntry);
    }

    function eventClickHandler(info: EventClickArg) {
        if (info.event.extendedProps.type === "busy-slot") {
            return;
        }

        const timeEntry = info.event.extendedProps.timeEntry as TimeEntry;
        setClickedEvent(timeEntry);
        setViewModalOpen(true);
    }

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

            {clickedEvent && (
                <UpdateTimeEntry
                    defaultData={clickedEvent}
                    closeHandler={() => setViewModalOpen(false)}
                    open={viewModalOpen}
                />
            )}

            <div className="">
                <FullCalendar
                    ref={calendarRef}
                    plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                    headerToolbar={{
                        left: "prev,next today",
                        center: "title",
                        right: "",
                    }}
                    initialView="timeGridWeek"
                    editable={true}
                    selectable={true}
                    selectMirror={true}
                    dayMaxEvents={true}
                    weekends={true}
                    slotDuration="00:15:00"
                    slotLabelInterval="00:15:00"
                    slotMinTime="00:00:00"
                    slotMaxTime="24:00:00"
                    eventResizableFromStart={true}
                    eventResize={eventResizeHandler}
                    initialEvents={calendarEvents}
                    eventClick={eventClickHandler}
                    select={handleDateSelect}
                    eventDrop={eventDropHandler}
                    slotLabelFormat={{
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                    }}
                />
            </div>
        </>
    );
}
