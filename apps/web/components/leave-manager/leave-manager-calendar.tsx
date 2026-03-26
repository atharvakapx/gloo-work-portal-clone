"use client";

import { useTeamLeaveCalendar } from "@/hooks/leaves";
import type {
    EventClickArg,
    EventSourceInput,
} from "@fullcalendar/core/index.js";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import type {
    BlockOutDate,
    LeaveApplication,
    PublicHoliday,
    UserBirthday,
} from "@gloo-work-portal/api-types";
import {
    LEAVE_APPLICATION_STATUS,
    LEAVE_TYPES,
} from "@gloo-work-portal/constants/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import {
    format,
    startOfMonth,
    endOfMonth,
    addMonths,
    subMonths,
    parse,
    setYear,
    addDays,
} from "date-fns";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

type CalendarEvent = {
    id: string;
    title: string;
    start: string;
    end?: string;
    allDay: boolean;
    backgroundColor: string;
    borderColor: string;
    textColor: string;
    extendedProps: {
        type: "leave" | "holiday" | "birthday" | "block-out";
        leaveApplication?: LeaveApplication;
        holiday?: PublicHoliday;
        birthday?: UserBirthday;
        blockOutDate?: BlockOutDate;
    };
};

const LEAVE_TYPE_COLORS: Record<string, { bg: string; border: string }> = {
    [LEAVE_TYPES.ANNUAL]: { bg: "#3B82F6", border: "#2563EB" },
    [LEAVE_TYPES.MEDICAL]: { bg: "#EF4444", border: "#DC2626" },
    [LEAVE_TYPES.CHILDCARE]: { bg: "#EC4899", border: "#DB2777" },
    [LEAVE_TYPES.COMPASSIONATE]: { bg: "#8B5CF6", border: "#7C3AED" },
    [LEAVE_TYPES.NATIONAL_SERVICE]: { bg: "#10B981", border: "#059669" },
    [LEAVE_TYPES.NO_PAY]: { bg: "#6B7280", border: "#4B5563" },
    [LEAVE_TYPES.TIME_OFF]: { bg: "#14B8A6", border: "#0D9488" },
    [LEAVE_TYPES.OFF_IN_LIEU]: { bg: "#16A34A", border: "#15803D" },
    [LEAVE_TYPES.OTHERS]: { bg: "#6366F1", border: "#4F46E5" },
};

function getLeaveTypeLabel(type: string): string {
    const labels: Record<string, string> = {
        [LEAVE_TYPES.ANNUAL]: "Annual",
        [LEAVE_TYPES.MEDICAL]: "Medical",
        [LEAVE_TYPES.CHILDCARE]: "Childcare",
        [LEAVE_TYPES.COMPASSIONATE]: "Compassionate",
        [LEAVE_TYPES.NATIONAL_SERVICE]: "NS",
        [LEAVE_TYPES.NO_PAY]: "No Pay",
        [LEAVE_TYPES.TIME_OFF]: "Time Off",
        [LEAVE_TYPES.OFF_IN_LIEU]: "Off-in-Lieu",
        [LEAVE_TYPES.OTHERS]: "Others",
    };
    return labels[type] || type;
}

function transformToCalendarEvents(
    leaves: LeaveApplication[],
    holidays: PublicHoliday[],
    birthdays: UserBirthday[],
    blockOutDates: BlockOutDate[],
    currentUserId: string
): CalendarEvent[] {
    const events: CalendarEvent[] = [];

    leaves
        .filter(
            (leave) =>
                leave.status === LEAVE_APPLICATION_STATUS.APPROVED ||
                leave.status === LEAVE_APPLICATION_STATUS.PENDING
        )
        .forEach((leave) => {
            const colors = LEAVE_TYPE_COLORS[leave.leaveType] || {
                bg: "#6366F1",
                border: "#4F46E5",
            };
            const isPending = leave.status === LEAVE_APPLICATION_STATUS.PENDING;
            const isOwnLeave = leave.user.id === currentUserId;

            const endDate = parse(leave.endDate, "yyyy-MM-dd", new Date());
            const endDatePlusOne = addDays(endDate, 1);

            const halfDaySuffix =
                leave.isHalfDay && leave.halfDayPeriod
                    ? ` (${leave.halfDayPeriod === "morning" ? "AM" : "PM"})`
                    : "";

            events.push({
                id: `leave-${leave.id}`,
                title: `${isPending ? "[Pending] " : ""}${isOwnLeave ? "You" : leave.user.name || "Unknown"} - ${getLeaveTypeLabel(leave.leaveType)}${halfDaySuffix}`,
                start: leave.startDate,
                end: format(endDatePlusOne, "yyyy-MM-dd"),
                allDay: true,
                backgroundColor: isPending ? `${colors.bg}80` : colors.bg,
                borderColor: isPending ? `${colors.border}80` : colors.border,
                textColor: "#FFFFFF",
                extendedProps: {
                    type: "leave",
                    leaveApplication: leave,
                },
            });
        });

    holidays.forEach((holiday) => {
        events.push({
            id: `holiday-${holiday.id}`,
            title: `${holiday.name} (${holiday.country})`,
            start: holiday.date,
            allDay: true,
            backgroundColor: "#22C55E",
            borderColor: "#16A34A",
            textColor: "#FFFFFF",
            extendedProps: {
                type: "holiday",
                holiday,
            },
        });
    });

    birthdays.forEach((birthday) => {
        const currentYear = new Date().getFullYear();
        const parsedBirthday = parse(
            birthday.birthday,
            "yyyy-MM-dd",
            new Date()
        );
        const birthdayDate = setYear(parsedBirthday, currentYear);

        events.push({
            id: `birthday-${birthday.id}`,
            title: `${birthday.name}'s Birthday`,
            start: format(birthdayDate, "yyyy-MM-dd"),
            allDay: true,
            backgroundColor: "#F97316",
            borderColor: "#EA580C",
            textColor: "#FFFFFF",
            extendedProps: {
                type: "birthday",
                birthday,
            },
        });
    });

    blockOutDates.forEach((blockOut) => {
        const endDate = parse(blockOut.endDate, "yyyy-MM-dd", new Date());
        const endDatePlusOne = addDays(endDate, 1);

        events.push({
            id: `blockout-${blockOut.id}`,
            title: `Block Out: ${blockOut.reason}`,
            start: blockOut.startDate,
            end: format(endDatePlusOne, "yyyy-MM-dd"),
            allDay: true,
            backgroundColor: "#DC2626",
            borderColor: "#B91C1C",
            textColor: "#FFFFFF",
            extendedProps: {
                type: "block-out",
                blockOutDate: blockOut,
            },
        });
    });

    return events;
}

type LeaveManagerCalendarProps = {
    currentUserId: string;
    isLeaveManagerAdmin: boolean;
};

export function LeaveManagerCalendar({
    currentUserId,
    isLeaveManagerAdmin,
}: LeaveManagerCalendarProps) {
    const router = useRouter();
    const calendarRef = useRef<FullCalendar | null>(null);
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const startDate = format(
        subMonths(startOfMonth(currentMonth), 1),
        "yyyy-MM-dd"
    );
    const endDate = format(
        addMonths(endOfMonth(currentMonth), 1),
        "yyyy-MM-dd"
    );

    const { data, isLoading, isError } = useTeamLeaveCalendar({
        startDate,
        endDate,
    });

    const calendarEvents = useMemo(() => {
        if (!data) return [];
        return transformToCalendarEvents(
            data.leaves,
            data.holidays,
            data.birthdays,
            data.blockOutDates,
            currentUserId
        );
    }, [data, currentUserId]);

    useEffect(() => {
        if (!calendarRef.current) return;

        const calendarApi = calendarRef.current.getApi();

        calendarApi.removeAllEvents();
        calendarApi.addEventSource(calendarEvents as EventSourceInput);
    }, [calendarEvents]);

    if (isError) {
        return <PageError />;
    }

    function handleEventClick(info: EventClickArg) {
        const { type, leaveApplication } = info.event.extendedProps;

        if (type === "leave" && leaveApplication) {
            const isOwnLeave = leaveApplication.user.id === currentUserId;

            if (isLeaveManagerAdmin || isOwnLeave) {
                router.push(
                    `/dashboard/leave-manager/applications/${leaveApplication.id}`
                );
            }
        }
    }

    function handleDatesSet(dateInfo: { start: Date; end: Date }) {
        const middleDate = new Date(
            (dateInfo.start.getTime() + dateInfo.end.getTime()) / 2
        );

        // Only update if month actually changed to prevent unnecessary re-renders
        if (
            middleDate.getMonth() !== currentMonth.getMonth() ||
            middleDate.getFullYear() !== currentMonth.getFullYear()
        ) {
            setCurrentMonth(middleDate);
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                    <div
                        className="h-3 w-3 rounded-full"
                        style={{
                            backgroundColor:
                                LEAVE_TYPE_COLORS[LEAVE_TYPES.ANNUAL].bg,
                        }}
                    />
                    <span className="text-sm">Annual</span>
                </div>
                <div className="flex items-center gap-2">
                    <div
                        className="h-3 w-3 rounded-full"
                        style={{
                            backgroundColor:
                                LEAVE_TYPE_COLORS[LEAVE_TYPES.MEDICAL].bg,
                        }}
                    />
                    <span className="text-sm">Medical</span>
                </div>
                <div className="flex items-center gap-2">
                    <div
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: "#22C55E" }}
                    />
                    <span className="text-sm">Public Holiday</span>
                </div>
                <div className="flex items-center gap-2">
                    <div
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: "#F97316" }}
                    />
                    <span className="text-sm">Birthday</span>
                </div>
                <div className="flex items-center gap-2">
                    <div
                        className="h-3 w-3 rounded-full"
                        style={{
                            backgroundColor:
                                LEAVE_TYPE_COLORS[LEAVE_TYPES.TIME_OFF].bg,
                        }}
                    />
                    <span className="text-sm">Time Off</span>
                </div>
                <div className="flex items-center gap-2">
                    <div
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: "#DC2626" }}
                    />
                    <span className="text-sm">Block Out</span>
                </div>
                <div className="flex items-center gap-2">
                    <div
                        className="h-3 w-3 rounded-full opacity-50"
                        style={{
                            backgroundColor:
                                LEAVE_TYPE_COLORS[LEAVE_TYPES.ANNUAL].bg,
                        }}
                    />
                    <span className="text-sm">Pending (muted)</span>
                </div>
            </div>

            <div className="bg-card border-border [&_.fc-button]:bg-background [&_.fc-button]:border-border [&_.fc-button]:text-foreground [&_.fc-button]:shadow-xs [&_.fc-button:hover]:bg-accent [&_.fc-button:hover]:text-accent-foreground [&_.fc-button-primary:not(:disabled):active]:bg-primary [&_.fc-button-primary:not(:disabled):active]:text-primary-foreground [&_.fc-button-primary:not(:disabled):active]:border-primary [&_.fc-button-primary:not(:disabled).fc-button-active]:bg-primary [&_.fc-button-primary:not(:disabled).fc-button-active]:text-primary-foreground [&_.fc-button-primary:not(:disabled).fc-button-active]:border-primary [&_.fc-toolbar-title]:text-foreground relative rounded-lg border p-4 [&_.fc-button]:rounded-md [&_.fc-button]:px-3 [&_.fc-button]:py-1.5 [&_.fc-button]:text-sm [&_.fc-button]:font-medium [&_.fc-toolbar-title]:font-semibold">
                {isLoading && (
                    <div className="bg-background/50 absolute inset-0 z-10 flex items-center justify-center rounded-lg">
                        <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
                    </div>
                )}
                <FullCalendar
                    ref={calendarRef}
                    plugins={[dayGridPlugin, interactionPlugin]}
                    initialDate={currentMonth}
                    headerToolbar={{
                        left: "prev,next today",
                        center: "title",
                        right: "dayGridMonth",
                    }}
                    initialView="dayGridMonth"
                    views={{
                        dayGridMonth: {
                            buttonText: "Month",
                        },
                    }}
                    selectable={false}
                    dayMaxEvents={3}
                    weekends={true}
                    initialEvents={calendarEvents}
                    eventClick={handleEventClick}
                    datesSet={handleDatesSet}
                    eventDisplay="block"
                    eventDidMount={(info) => {
                        if (isLeaveManagerAdmin) return;
                        const { type, leaveApplication } =
                            info.event.extendedProps;
                        if (
                            type === "leave" &&
                            leaveApplication &&
                            leaveApplication.user.id !== currentUserId
                        ) {
                            info.el.style.cursor = "default";
                        }
                    }}
                />
            </div>
        </div>
    );
}
