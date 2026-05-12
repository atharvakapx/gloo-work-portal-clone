"use client";

import { useDeleteTimeEntry } from "@/hooks/time-entry/useDeleteTimeEntry";
import { useUpdateTimeEntry } from "@/hooks/time-entry/useUpdateTimeEntry";
import { useUserTimeEntries } from "@/hooks/users/useUserTimeEntries";
import { useSession } from "@/lib/auth";
import { transformToFullCalendarEvents } from "@/lib/calendar";
import type {
    DateSelectArg,
    EventClickArg,
    EventDropArg,
} from "@fullcalendar/core/index.js";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin, {
    Draggable,
    type DropArg,
    type EventResizeDoneArg,
} from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import type { TimeEntry } from "@gloo-work-portal/api-types";
import { TIME_ENTRY_TYPES, USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Calendar as CalendarPicker } from "@gloo-work-portal/ui/components/calendar";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getDateDifferenceInHours } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import type { UpdateTimeEntrySchema } from "@gloo-work-portal/validators/time-entry";
import { Calendar as CalendarIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useRef, useState } from "react";
import { CreateTimeEntry } from "./create-time-entry";
import { UnscheduledTasksRow } from "./unscheduled-tasks-row";
import { UpdateTimeEntry } from "./update-time-entry";

// Helper functions for date/time formatting
function formatLocalDateOnly(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatLocalTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
}

// Format YYYY-MM-DD or ISO string for user-facing display
function formatDueDate(dateStr: string): string {
    const dateOnly = dateStr.split("T")[0];
    const [year, month, day] = dateOnly.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString();
}

// Helper to check if a date is in the past
function isDateInPast(date: Date, isAllDay: boolean): boolean {
    const now = new Date();

    if (isAllDay) {
        const checkDate = new Date(date);
        checkDate.setHours(0, 0, 0, 0);
        const today = new Date(now);
        today.setHours(0, 0, 0, 0);
        return checkDate < today;
    }

    return date < now;
}

// Helper to check if a date is beyond the due date
function isDateBeyondDueDate(date: Date, dueDate: string | null): boolean {
    if (!dueDate) return false;

    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    // Parse dueDate string as local date to avoid UTC interpretation
    const dateOnly = dueDate.split("T")[0];
    const [year, month, day] = dateOnly.split("-").map(Number);
    const dueDateObj = new Date(year, month - 1, day, 0, 0, 0, 0);

    return checkDate > dueDateObj;
}

const contextMenuHandlers = new WeakMap<HTMLElement, (e: MouseEvent) => void>();

export function TimeManagerCalendar({ userId }: { userId: string }) {
    const { data: session } = useSession();
    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;
    const { data, isLoading, isError } = useUserTimeEntries({ userId });
    const { mutateAsync: updateTimeEntry } = useUpdateTimeEntry();
    const { mutateAsync: deleteTimeEntryMutation } = useDeleteTimeEntry();
    const calendarRef = useRef<FullCalendar | null>(null);
    const unscheduledContainerRef = useRef<HTMLDivElement | null>(null);
    const draggableRef = useRef<Draggable | null>(null);
    const { theme, resolvedTheme } = useTheme();
    const isDarkMode = resolvedTheme === "dark" || theme === "dark";

    const [open, setOpen] = useState(false);
    const [clickedEvent, setClickedEvent] = useState<null | TimeEntry>(null);
    const [viewModalOpen, setViewModalOpen] = useState(false);

    const [selectedInfo, setSelectedInfo] = useState<DateSelectArg | null>(
        null
    );
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
    const [contextMenu, setContextMenu] = useState<{
        x: number;
        y: number;
        entry: TimeEntry;
    } | null>(null);
    const [deleteDialogEntry, setDeleteDialogEntry] =
        useState<TimeEntry | null>(null);

    const calendarEvents = useMemo(
        () =>
            transformToFullCalendarEvents(
                data?.entries ?? [],
                data?.calendarBusySlots ?? [],
                isDarkMode
            ),
        [data?.entries, data?.calendarBusySlots, isDarkMode]
    );

    // Events are managed reactively via the `events` prop on FullCalendar.
    // No manual removeAllEvents/addEventSource needed.

    // Initialize FullCalendar Draggable for external drag and drop
    useEffect(() => {
        if (!unscheduledContainerRef.current) return;

        // Destroy previous instance if it exists
        if (draggableRef.current) {
            draggableRef.current.destroy();
        }

        // Create new Draggable instance
        draggableRef.current = new Draggable(unscheduledContainerRef.current, {
            itemSelector: "[data-event]",
            eventData: (eventEl) => {
                const entryId = eventEl.getAttribute("data-entry-id");
                const title = eventEl.getAttribute("data-title") || "";
                const duration = parseFloat(
                    eventEl.getAttribute("data-duration") || "0.5"
                );
                const taskId = eventEl.getAttribute("data-task-id") || "";
                const taskDueDate =
                    eventEl.getAttribute("data-task-due-date") || "";

                return {
                    id: entryId,
                    title,
                    duration: `${Math.floor(duration)}:${Math.round(
                        (duration % 1) * 60
                    )
                        .toString()
                        .padStart(2, "0")}`,
                    extendedProps: {
                        entryId,
                        taskId,
                        taskDueDate,
                        isFromUnscheduled: true,
                    },
                };
            },
        });

        return () => {
            if (draggableRef.current) {
                draggableRef.current.destroy();
                draggableRef.current = null;
            }
        };
    }, [data?.entries]);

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
            const selectedStart = new Date(selectInfo.start);

            if (isDateInPast(selectedStart, selectInfo.allDay)) {
                const toast = new ToastNotification("past-time-validation");
                toast.error("Cannot add time entries in the past", {
                    description: selectInfo.allDay
                        ? "You can't add time entries for past dates."
                        : "You can't add time entries for past times.",
                });
                selectInfo.view.calendar.unselect();
                return;
            }
        }

        setSelectedInfo(selectInfo);
        setOpen(true);
    }

    function onCreateHandler() {
        if (!selectedInfo) return;

        selectedInfo.view.calendar.unselect();
        setSelectedInfo(null);
    }

    async function eventDropHandler(info: EventDropArg) {
        const { event } = info;
        const timeEntry = event.extendedProps.timeEntry as TimeEntry;
        const toast = new ToastNotification("update-time-entry");

        if (!event.start) {
            info.revert();
            return;
        }

        // Check if moving to the past (only for non-admins)
        if (!isAdmin && isDateInPast(event.start, event.allDay)) {
            toast.error("Cannot move time entries to the past", {
                description: event.allDay
                    ? "You can't move time entries to past dates."
                    : "You can't move time entries to past times.",
            });
            info.revert();
            return;
        }

        // Check if moving beyond the task's due date (only for non-admins)
        if (
            !isAdmin &&
            timeEntry.task?.dueDate &&
            isDateBeyondDueDate(event.start, timeEntry.task.dueDate)
        ) {
            toast.error("Cannot move beyond due date", {
                description: `This task is due on ${formatDueDate(timeEntry.task.dueDate)}. You cannot schedule it after the due date.`,
            });
            info.revert();
            return;
        }

        let timeDiffInHours = undefined;

        if (event.end && event.start) {
            timeDiffInHours = getDateDifferenceInHours(event.end, event.start);
        }

        try {
            const payload: Partial<UpdateTimeEntrySchema> & { id: string } = {
                id: timeEntry.id,
                startTime: formatLocalTime(event.start),
                date: formatLocalDateOnly(event.start),
                ...(event.end && { endTime: formatLocalTime(event.end) }),
                allDay: event.allDay,
                durationInHours: timeDiffInHours,
            };

            toast.loading("Updating time entry");

            const response = await updateTimeEntry(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Time Entry updated successfully!");
        } catch (error) {
            toast.error("Failed to update time entry", {
                description: getErrorMessage(error),
            });
            info.revert();
        }
    }

    async function eventResizeHandler(info: EventResizeDoneArg) {
        const { event } = info;
        const timeEntry = event.extendedProps.timeEntry as TimeEntry;
        const toast = new ToastNotification("update-time-entry");

        if (!event.start || !event.end) {
            info.revert();
            return;
        }

        // Check if resizing extends beyond the task's due date (only for non-admins)
        if (
            !isAdmin &&
            timeEntry.task?.dueDate &&
            isDateBeyondDueDate(event.end, timeEntry.task.dueDate)
        ) {
            toast.error("Cannot extend beyond due date", {
                description: `This task is due on ${formatDueDate(timeEntry.task.dueDate)}. You cannot extend it past the due date.`,
            });
            info.revert();
            return;
        }

        const timeDiffInHours = getDateDifferenceInHours(
            event.end,
            event.start
        );

        try {
            const payload: Partial<UpdateTimeEntrySchema> & { id: string } = {
                id: timeEntry.id,
                startTime: formatLocalTime(event.start),
                date: formatLocalDateOnly(event.start),
                endTime: formatLocalTime(event.end),
                allDay: event.allDay,
                durationInHours: timeDiffInHours,
            };

            toast.loading("Updating time entry");

            const response = await updateTimeEntry(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Time Entry updated successfully!");
        } catch (error) {
            toast.error("Failed to update time entry", {
                description: getErrorMessage(error),
            });
            info.revert();
        }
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

    // Handle drop from unscheduled tasks row to calendar
    async function handleExternalDrop(info: DropArg) {
        const toast = new ToastNotification("schedule-time-entry");

        // Get entry data from the dragged element
        const entryId = info.draggedEl.dataset.entryId;
        const duration = parseFloat(info.draggedEl.dataset.duration || "0.5");
        const taskDueDate = info.draggedEl.dataset.taskDueDate || "";

        if (!entryId) {
            toast.error("Failed to schedule entry", {
                description: "Could not identify the time entry",
            });
            // Remove the event from the calendar
            const calendarApi = calendarRef.current?.getApi();
            const event = calendarApi?.getEventById(entryId ?? "");
            event?.remove();
            return;
        }

        // Calculate start and end times
        const dropDate = info.date;
        const endDate = new Date(
            dropDate.getTime() + duration * 60 * 60 * 1000
        );

        // Check if dropping in the past (only for non-admins)
        if (!isAdmin && isDateInPast(dropDate, info.allDay)) {
            toast.error("Cannot schedule in the past", {
                description: info.allDay
                    ? "You can't schedule time entries for past dates."
                    : "You can't schedule time entries for past times.",
            });
            // Remove the event from the calendar
            const calendarApi = calendarRef.current?.getApi();
            const event = calendarApi?.getEventById(entryId);
            event?.remove();
            return;
        }

        // Check if dropping beyond the task's due date (only for non-admins)
        if (
            !isAdmin &&
            taskDueDate &&
            isDateBeyondDueDate(dropDate, taskDueDate)
        ) {
            toast.error("Cannot schedule beyond due date", {
                description: `This task is due on ${formatDueDate(taskDueDate)}. You cannot schedule it after the due date.`,
            });
            // Remove the event from the calendar
            const calendarApi = calendarRef.current?.getApi();
            const event = calendarApi?.getEventById(entryId);
            event?.remove();
            return;
        }

        try {
            toast.loading("Scheduling time entry...");

            const response = await updateTimeEntry({
                id: entryId,
                date: formatLocalDateOnly(dropDate),
                startTime: formatLocalTime(dropDate),
                endTime: formatLocalTime(endDate),
                isUnscheduled: false, // Mark as scheduled now
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Time entry scheduled successfully!");
        } catch (error) {
            toast.error("Failed to schedule time entry", {
                description: getErrorMessage(error),
            });
            // Remove the event from the calendar on failure
            const calendarApi = calendarRef.current?.getApi();
            const event = calendarApi?.getEventById(entryId);
            event?.remove();
        }
    }

    async function handleDeleteEntry() {
        if (!deleteDialogEntry) return;

        const toast = new ToastNotification("delete-time-entry");

        try {
            toast.loading("Deleting time entry...");

            const response = await deleteTimeEntryMutation(
                deleteDialogEntry.id
            );

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Time entry deleted successfully!");
        } catch (error) {
            toast.error("Failed to delete time entry", {
                description: getErrorMessage(error),
            });
        } finally {
            setDeleteDialogEntry(null);
        }
    }

    return (
        <>
            {/* Right-click context menu */}
            {contextMenu && (
                <>
                    <div
                        className="fixed inset-0 z-50"
                        onClick={() => setContextMenu(null)}
                        onContextMenu={(e) => {
                            e.preventDefault();
                            setContextMenu(null);
                        }}
                    />
                    <div
                        className="bg-popover text-popover-foreground border-border fixed z-50 min-w-[160px] overflow-hidden rounded-md border p-1 shadow-md"
                        style={{
                            left: Math.min(
                                contextMenu.x,
                                window.innerWidth - 180
                            ),
                            top: Math.min(
                                contextMenu.y,
                                window.innerHeight - 50
                            ),
                        }}
                    >
                        <button
                            className="hover:bg-destructive/10 text-destructive flex w-full items-center rounded-sm px-3 py-2 text-sm"
                            onClick={() => {
                                setDeleteDialogEntry(contextMenu.entry);
                                setContextMenu(null);
                            }}
                        >
                            Delete
                        </button>
                    </div>
                </>
            )}

            {/* Delete confirmation dialog */}
            <AlertDialog
                open={!!deleteDialogEntry}
                onOpenChange={(open) => {
                    if (!open) setDeleteDialogEntry(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Time Entry</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete{" "}
                            <span className="font-semibold">
                                &quot;{deleteDialogEntry?.title}&quot;
                            </span>
                            ? This will remove the time entry.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteEntry}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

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

            {/* Unscheduled Tasks Row - Drag tasks from here to schedule */}
            <UnscheduledTasksRow
                entries={data.entries}
                containerRef={unscheduledContainerRef}
            />

            <div className="mb-3 flex justify-end">
                <Popover
                    open={isDatePickerOpen}
                    onOpenChange={setIsDatePickerOpen}
                >
                    <PopoverTrigger asChild>
                        <Button variant="outline" size="sm">
                            <CalendarIcon className="mr-2 size-4" />
                            Jump to Date
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                        <CalendarPicker
                            mode="single"
                            onSelect={(date) => {
                                if (date && calendarRef.current) {
                                    calendarRef.current.getApi().gotoDate(date);
                                    setIsDatePickerOpen(false);
                                }
                            }}
                            initialFocus
                        />
                    </PopoverContent>
                </Popover>
            </div>

            <div className="bg-card border-border [&_.fc-button]:bg-background [&_.fc-button]:border-border [&_.fc-button]:text-foreground [&_.fc-button]:shadow-xs [&_.fc-button:hover]:bg-accent [&_.fc-button:hover]:text-accent-foreground [&_.fc-button-primary:not(:disabled):active]:bg-primary [&_.fc-button-primary:not(:disabled):active]:text-primary-foreground [&_.fc-button-primary:not(:disabled):active]:border-primary [&_.fc-button-primary:not(:disabled).fc-button-active]:bg-primary [&_.fc-button-primary:not(:disabled).fc-button-active]:text-primary-foreground [&_.fc-button-primary:not(:disabled).fc-button-active]:border-primary [&_.fc-toolbar-title]:text-foreground [&_.fc-event-urgent]:bg-destructive/10 [&_.fc-event-urgent]:border-l-destructive [&_.fc-col-header-cell]:text-muted-foreground [&_.fc-timegrid-slot-label]:text-muted-foreground [&_.fc-col-header-cell]:bg-card [&_.fc-timegrid-axis]:bg-card [&_.fc-daygrid-body]:bg-card rounded-xl border p-5 shadow-sm [&_.fc-button]:rounded-md [&_.fc-button]:px-3 [&_.fc-button]:py-1.5 [&_.fc-button]:text-sm [&_.fc-button]:font-medium [&_.fc-col-header-cell]:text-xs [&_.fc-col-header-cell]:font-medium [&_.fc-daygrid-event]:shadow-sm [&_.fc-event-urgent]:border-l-4 [&_.fc-event-urgent]:font-semibold [&_.fc-event]:rounded-md [&_.fc-event]:border-l-4 [&_.fc-event]:px-2 [&_.fc-event]:py-0.5 [&_.fc-scrollgrid-section-header]:sticky [&_.fc-scrollgrid-section-header]:top-0 [&_.fc-scrollgrid-section-header]:z-10 [&_.fc-timegrid-event]:shadow-sm [&_.fc-timegrid-slot-label]:text-xs [&_.fc-toolbar-title]:text-lg [&_.fc-toolbar-title]:font-semibold">
                <FullCalendar
                    ref={calendarRef}
                    plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                    headerToolbar={{
                        left: "prev,next today",
                        center: "title",
                        right: "dayGridMonth,timeGridWeek,timeGridDay",
                    }}
                    initialView="timeGridWeek"
                    stickyHeaderDates={true}
                    views={{
                        dayGridMonth: {
                            buttonText: "Month",
                            dayHeaderFormat: { weekday: "long" },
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
                    scrollTimeReset={false}
                    eventResizableFromStart={true}
                    eventResize={eventResizeHandler}
                    events={calendarEvents}
                    eventClick={eventClickHandler}
                    select={handleDateSelect}
                    eventDrop={eventDropHandler}
                    droppable={true}
                    drop={handleExternalDrop}
                    eventDidMount={(info) => {
                        const eventType = info.event.extendedProps.type;
                        if (eventType === "busy-slot") return;

                        // Sync indicator dot
                        const syncStatus = info.event.extendedProps
                            .googleSyncStatus as
                            | "unsynced"
                            | "pending"
                            | "synced"
                            | "error"
                            | "stale"
                            | null
                            | undefined;
                        if (
                            syncStatus === "pending" ||
                            syncStatus === "error" ||
                            syncStatus === "stale"
                        ) {
                            const dot = document.createElement("span");
                            dot.className = "fc-event-sync-indicator";
                            dot.style.position = "absolute";
                            dot.style.top = "3px";
                            dot.style.right = "3px";
                            dot.style.width = "6px";
                            dot.style.height = "6px";
                            dot.style.borderRadius = "9999px";
                            dot.style.pointerEvents = "none";
                            if (syncStatus === "pending") {
                                dot.style.backgroundColor = "#f59e0b";
                                dot.style.opacity = "0.85";
                                dot.title = "Syncing to Google Calendar…";
                            } else if (syncStatus === "error") {
                                dot.style.backgroundColor = "#dc2626";
                                dot.title = "Google Calendar sync failed";
                            } else {
                                // stale
                                dot.style.backgroundColor = "#9ca3af";
                                dot.title =
                                    "No longer syncing to Google Calendar";
                            }
                            // Ensure parent has relative positioning so absolute child anchors correctly
                            const computed = window.getComputedStyle(info.el);
                            if (computed.position === "static") {
                                info.el.style.position = "relative";
                            }
                            info.el.appendChild(dot);
                        }

                        const handler = (e: MouseEvent) => {
                            e.preventDefault();
                            const timeEntry = info.event.extendedProps
                                .timeEntry as TimeEntry;
                            if (
                                timeEntry &&
                                timeEntry.type !== TIME_ENTRY_TYPES.LEAVE
                            ) {
                                setContextMenu({
                                    x: e.clientX,
                                    y: e.clientY,
                                    entry: timeEntry,
                                });
                            }
                        };
                        info.el.addEventListener("contextmenu", handler);
                        contextMenuHandlers.set(info.el, handler);
                    }}
                    eventWillUnmount={(info) => {
                        const handler = contextMenuHandlers.get(info.el);
                        if (handler) {
                            info.el.removeEventListener("contextmenu", handler);
                            contextMenuHandlers.delete(info.el);
                        }
                        const dot = info.el.querySelector(
                            ".fc-event-sync-indicator"
                        );
                        if (dot) dot.remove();
                    }}
                    slotLabelFormat={{
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                    }}
                    dayHeaderContent={(arg) => {
                        const view = arg.view?.type;
                        if (view === "dayGridMonth") {
                            return arg.text;
                        }
                        const date = arg.date;
                        const day = String(date.getDate()).padStart(2, "0");
                        const month = String(date.getMonth() + 1).padStart(
                            2,
                            "0"
                        );
                        const weekday = date
                            .toLocaleDateString("en-US", {
                                weekday: "short",
                            })
                            .toUpperCase();
                        return `${weekday} ${day}/${month}`;
                    }}
                />
            </div>
        </>
    );
}
