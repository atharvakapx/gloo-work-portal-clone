"use client";

import { useUpdateTimeEntry } from "@/hooks/time-entry/useUpdateTimeEntry";
import { useUserTimeEntries } from "@/hooks/users/useUserTimeEntries";
import { useSession } from "@/lib/auth";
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
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getDateDifferenceInHours } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import type { UpdateTimeEntrySchema } from "@gloo-work-portal/validators/time-entry";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { CreateTimeEntry } from "./create-time-entry";
import { UpdateTimeEntry } from "./update-time-entry";

export function TimeManagerCalendar({ userId }: { userId: string }) {
    const { data: session } = useSession();
    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;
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
        // Check if selected time is in the past (only for non-admins)
        if (!isAdmin) {
            const now = new Date();
            const selectedStart = new Date(selectInfo.start);

            // If allDay, compare dates only; otherwise compare full datetime
            if (selectInfo.allDay) {
                const selectedDate = new Date(selectedStart);
                selectedDate.setHours(0, 0, 0, 0);
                const today = new Date(now);
                today.setHours(0, 0, 0, 0);

                if (selectedDate < today) {
                    const toast = new ToastNotification("past-time-validation");
                    toast.error("Cannot add time entries in the past", {
                        description:
                            "You can't add time entries for past dates.",
                    });
                    return;
                }
            } else {
                if (selectedStart < now) {
                    const toast = new ToastNotification("past-time-validation");
                    toast.error("Cannot add time entries in the past", {
                        description:
                            "You can't add time entries for past times.",
                    });
                    return;
                }
            }
        }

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

        // Check if updated time is in the past (only for non-admins)
        if (!isAdmin && event.start) {
            const now = new Date();
            const updatedStart = new Date(event.start);

            if (event.allDay) {
                const updatedDate = new Date(updatedStart);
                updatedDate.setHours(0, 0, 0, 0);
                const today = new Date(now);
                today.setHours(0, 0, 0, 0);

                if (updatedDate < today) {
                    toast.error("Cannot move time entries to the past", {
                        description:
                            "You can't move time entries to past dates.",
                    });
                    return;
                }
            } else {
                if (updatedStart < now) {
                    toast.error("Cannot move time entries to the past", {
                        description:
                            "You can't move time entries to past times.",
                    });
                    return;
                }
            }
        }

        let timeDiffInHours = undefined;

        if (event.end && event.start) {
            timeDiffInHours = getDateDifferenceInHours(event.end, event.start);
        }

        try {
            // Format date and time using local methods to avoid UTC conversion
            const formatLocalDateOnly = (date: Date): string => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, "0");
                const day = String(date.getDate()).padStart(2, "0");
                return `${year}-${month}-${day}`;
            };

            const formatLocalTime = (date: Date): string => {
                const hours = String(date.getHours()).padStart(2, "0");
                const minutes = String(date.getMinutes()).padStart(2, "0");
                const seconds = String(date.getSeconds()).padStart(2, "0");
                return `${hours}:${minutes}:${seconds}`;
            };

            const payload: Partial<UpdateTimeEntrySchema> & { id: string } = {
                id: timeEntry.id,
                ...(event.start && {
                    startTime: formatLocalTime(event.start),
                    date: new Date(formatLocalDateOnly(event.start)),
                }),
                ...(event.end && { endTime: formatLocalTime(event.end) }),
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
        const eventType = info.event.extendedProps.type;
        if (eventType === "busy-slot") {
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

            <div className="bg-card border-border [&_.fc-button]:bg-background [&_.fc-button]:border-border [&_.fc-button]:text-foreground [&_.fc-button]:shadow-xs [&_.fc-button:hover]:bg-accent [&_.fc-button:hover]:text-accent-foreground [&_.fc-button-primary:not(:disabled):active]:bg-primary [&_.fc-button-primary:not(:disabled):active]:text-primary-foreground [&_.fc-button-primary:not(:disabled):active]:border-primary [&_.fc-button-primary:not(:disabled).fc-button-active]:bg-primary [&_.fc-button-primary:not(:disabled).fc-button-active]:text-primary-foreground [&_.fc-button-primary:not(:disabled).fc-button-active]:border-primary [&_.fc-toolbar-title]:text-foreground [&_.fc-event-urgent]:border-l-primary rounded-lg border p-4 [&_.fc-button]:rounded-md [&_.fc-button]:px-3 [&_.fc-button]:py-1.5 [&_.fc-button]:text-sm [&_.fc-button]:font-medium [&_.fc-event-urgent]:border-l-4 [&_.fc-toolbar-title]:font-semibold">
                <FullCalendar
                    ref={calendarRef}
                    plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                    headerToolbar={{
                        left: "prev,next today",
                        center: "title",
                        right: "dayGridMonth,timeGridWeek,timeGridDay",
                    }}
                    initialView="timeGridWeek"
                    views={{
                        dayGridMonth: {
                            buttonText: "Month",
                        },
                        timeGridWeek: {
                            buttonText: "Week",
                        },
                        timeGridDay: {
                            buttonText: "Day",
                        },
                    }}
                    editable={true}
                    selectable={true}
                    selectMirror={true}
                    dayMaxEvents={true}
                    weekends={true}
                    slotDuration="00:15:00"
                    slotLabelInterval="00:15:00"
                    slotMinTime="00:00:00"
                    slotMaxTime="24:00:00"
                    scrollTime="09:30:00"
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
                    dayHeaderFormat={{
                        weekday: "short",
                        day: "2-digit",
                        month: "2-digit",
                    }}
                />
            </div>
        </>
    );
}
