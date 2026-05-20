import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    clientTable,
    leadTable,
    projectTable,
    recurrencePatternTable,
    taskTable,
    timeEntryTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewTimeEntry } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateTimeEntrySchema,
    UpdateTimeEntrySchema,
} from "@gloo-work-portal/validators/time-entry";
import { SQL, and, eq, isNull, not, exists, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";
import { getBusyTimeFromGoogleCalendar } from "./calendar";
import { enqueueGoogleCalendarPush } from "./google-calendar/push";

function getTimeEntrySelect() {
    return {
        id: timeEntryTable.id,
        title: timeEntryTable.title,
        allDay: timeEntryTable.allDay,
        category: timeEntryTable.category,
        date: timeEntryTable.date,
        startTime: timeEntryTable.startTime,
        endTime: timeEntryTable.endTime,
        durationInHours: timeEntryTable.durationInHours,
        description: timeEntryTable.description,
        notes: timeEntryTable.notes,
        additionalLinks: timeEntryTable.additionalLinks,
        isHighPriority: timeEntryTable.isHighPriority,
        isUnscheduled: timeEntryTable.isUnscheduled,
        timezone: timeEntryTable.timezone,
        type: timeEntryTable.type,
        createdBy: {
            id: alias(users, "created_by").id,
            name: alias(users, "created_by").name,
        },
        user: {
            id: alias(users, "user").id,
            name: alias(users, "user").name,
        },
        project: {
            id: projectTable.id,
            title: projectTable.title,
        },
        client: {
            id: clientTable.id,
            name: clientTable.organizationName ?? "Unknown",
        },
        task: {
            id: taskTable.id,
            title: taskTable.title,
            dueDate: taskTable.dueDate,
        },
        lead: {
            id: leadTable.id,
            projectName: leadTable.projectName,
            companyName: leadTable.companyName,
        },
        googleSyncStatus: timeEntryTable.googleSyncStatus,
    };
}

export async function createTimeEntry(
    data: CreateTimeEntrySchema & { submittedBy: string }
) {
    const [existingUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, data.userId), eq(users.isDeleted, false)));

    if (!existingUser) {
        throw new Error("User not found!");
    }

    if (data.projectId) {
        const [existingProject] = await db
            .select({ id: projectTable.id })
            .from(projectTable)
            .where(eq(projectTable.id, data.projectId));

        if (!existingProject) {
            throw new Error("Project not found!");
        }
    }

    if (data.clientId) {
        const [existingClient] = await db
            .select({ id: clientTable.id })
            .from(clientTable)
            .where(eq(clientTable.id, data.clientId));

        if (!existingClient) {
            throw new Error("Client not found!");
        }
    }

    if (data.leadId) {
        const [existingLead] = await db
            .select({ id: leadTable.id })
            .from(leadTable)
            .where(eq(leadTable.id, data.leadId));

        if (!existingLead) {
            throw new Error("Lead not found!");
        }
    }

    const entryData: NewTimeEntry = {
        category: data.category,
        createdBy: data.submittedBy,
        durationInHours: data.durationInHours.toString(),
        endTime: data.endTime ?? null,
        startTime: data.startTime ?? null,
        date: data.date,
        title: data.title,
        userId: data.userId,
        allDay: data.allDay,
        clientId: data.clientId,
        color: data.color,
        description: data.description,
        hourlyRate: data.hourlyRate?.toFixed(2),
        isHighPriority: data.isHighPriority,
        isUnscheduled: data.isUnscheduled ?? false,
        notes: data.notes,
        additionalLinks: data.additionalLinks,
        location: data.location,
        type: data.type,
        timezone: data.timezone,
        originalDate: data.originalDate ?? undefined,
        meetingUrl: data.meetingUrl,
        projectId: data.projectId,
        isRecurrenceException: data.isRecurrenceException,
        taskId: data.taskId,
        leadId: data.leadId,
    };

    const [timeEntry] = await db
        .insert(timeEntryTable)
        .values(entryData)
        .returning({
            id: timeEntryTable.id,
        });

    if (timeEntry?.id) {
        try {
            await enqueueGoogleCalendarPush({
                kind: "create",
                entryId: timeEntry.id,
            });
        } catch (err) {
            console.error("[google-calendar] enqueue create failed:", err);
        }
    }

    return timeEntry;
}

export async function getAllTimeEntriesOfUser(
    params: ApiParams,
    { userId }: { userId: string }
) {
    const { sort, search } = params;

    const searchWhere = buildSearchQuery({
        table: projectTable,
        search,
        searchColumns: ["title"],
    });

    let defaultWhere: SQL<unknown> = and(
        eq(timeEntryTable.userId, userId),
        eq(timeEntryTable.isDeleted, false),
        isNull(timeEntryTable.cancelledAt),
        or(
            isNull(timeEntryTable.taskId),
            not(
                exists(
                    db
                        .select({ id: taskTable.id })
                        .from(taskTable)
                        .where(
                            and(
                                eq(taskTable.id, timeEntryTable.taskId),
                                eq(taskTable.isDeleted, true)
                            )
                        )
                )
            )
        ),
        or(
            isNull(timeEntryTable.projectId),
            not(
                exists(
                    db
                        .select({ id: projectTable.id })
                        .from(projectTable)
                        .where(
                            and(
                                eq(projectTable.id, timeEntryTable.projectId),
                                eq(projectTable.isDeleted, true)
                            )
                        )
                )
            )
        )
    ) as SQL<unknown>;

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    //  Sorting
    const sortingQuery = buildSortQuery({
        table: projectTable,
        sort,
        sortColumns: ["startDate", "endDate", "date"],
    });

    const userTable = alias(users, "user");
    const createdByTable = alias(users, "created_by");

    const query = db
        .select(getTimeEntrySelect())
        .from(timeEntryTable)
        .innerJoin(userTable, eq(timeEntryTable.userId, userTable.id))
        .innerJoin(
            createdByTable,
            eq(timeEntryTable.createdBy, createdByTable.id)
        )
        .leftJoin(projectTable, eq(timeEntryTable.projectId, projectTable.id))
        .leftJoin(clientTable, eq(timeEntryTable.clientId, clientTable.id))
        .leftJoin(taskTable, eq(timeEntryTable.taskId, taskTable.id))
        .leftJoin(leadTable, eq(timeEntryTable.leadId, leadTable.id))
        .leftJoin(
            recurrencePatternTable,
            eq(timeEntryTable.recurrencePatternId, recurrencePatternTable.id)
        )
        .where(defaultWhere);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const timeEntries = await query;

    const calendarBusySlots = await getBusyTimeFromGoogleCalendar(userId);

    const totalProjectsCount = await getTotalCount({
        table: timeEntryTable,
        where: defaultWhere,
    });

    return {
        entries: timeEntries,
        calendarBusySlots,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount: totalProjectsCount,
        }),
    };
}

export async function updateTimeEntry(
    data: UpdateTimeEntrySchema & { id: string }
) {
    const [existingEntry] = await db
        .select({
            id: timeEntryTable.id,
            taskId: timeEntryTable.taskId,
            isDeleted: timeEntryTable.isDeleted,
            isUnscheduled: timeEntryTable.isUnscheduled,
            googleEventId: timeEntryTable.googleEventId,
            googleCalendarId: timeEntryTable.googleCalendarId,
        })
        .from(timeEntryTable)
        .where(eq(timeEntryTable.id, data.id));

    if (!existingEntry || existingEntry.isDeleted) {
        throw new Error("Time entry not found!");
    }

    const entryData: Partial<NewTimeEntry> = {};

    // Core
    if (data.title) entryData.title = data.title;
    if (data.description) entryData.description = data.description;
    if (data.type) entryData.type = data.type;

    // Project/Client
    if (data.clientId) {
        const [client] = await db
            .select({ id: clientTable.id })
            .from(clientTable)
            .where(eq(clientTable.id, data.clientId));

        if (!client) {
            throw new Error("Client not found.");
        }

        entryData.clientId = data.clientId;
    }

    if (data.projectId) {
        const [project] = await db
            .select({ id: projectTable.id })
            .from(projectTable)
            .where(eq(projectTable.id, data.projectId));

        if (!project) {
            throw new Error("Project not found.");
        }

        entryData.projectId = data.projectId;
    }

    if (data.taskId) {
        entryData.taskId = data.taskId;
    }

    if (data.leadId) {
        const [lead] = await db
            .select({ id: leadTable.id })
            .from(leadTable)
            .where(eq(leadTable.id, data.leadId));

        if (!lead) {
            throw new Error("Lead not found.");
        }

        entryData.leadId = data.leadId;
    }

    // Time
    if (data.date) entryData.date = data.date;
    if (data.startTime !== undefined) entryData.startTime = data.startTime;
    if (data.endTime !== undefined) entryData.endTime = data.endTime;
    if (data.timezone) entryData.timezone = data.timezone;
    if (data.allDay !== undefined) entryData.allDay = data.allDay;
    if (data.isUnscheduled !== undefined)
        entryData.isUnscheduled = data.isUnscheduled;

    // Duration
    if (data.durationInHours)
        entryData.durationInHours = data.durationInHours.toString();

    // Classification
    if (data.category) entryData.category = data.category;
    if (data.hourlyRate) entryData.hourlyRate = data.hourlyRate.toFixed(2);

    // Visual
    if (data.color) entryData.color = data.color;
    if (data.isHighPriority !== undefined)
        entryData.isHighPriority = data.isHighPriority;

    // Location
    if (data.location) entryData.location = data.location;
    if (data.meetingUrl) entryData.meetingUrl = data.meetingUrl;

    // Recurrence
    if (data.recurrencePatternId)
        entryData.recurrencePatternId = data.recurrencePatternId;

    if (data.originalDate) entryData.originalDate = data.originalDate;

    if (data.isRecurrenceException !== undefined)
        entryData.isRecurrenceException = data.isRecurrenceException;

    // Notes
    if (data.notes) entryData.notes = data.notes;

    // Additional Links
    if (data.additionalLinks !== undefined)
        entryData.additionalLinks = data.additionalLinks;

    await db
        .update(timeEntryTable)
        .set(entryData)
        .where(eq(timeEntryTable.id, data.id));

    // Sync task schedule when time entry date/time changes
    // Get the taskId from either the update data or existing entry
    const taskIdToSync = data.taskId || existingEntry.taskId;

    if (
        taskIdToSync &&
        (data.date ||
            data.startTime !== undefined ||
            data.endTime !== undefined)
    ) {
        const taskUpdateData: {
            startDate?: string;
            startTime?: string | null;
            endTime?: string | null;
        } = {};

        // Sync date: time entry date -> task startDate
        if (data.date) {
            taskUpdateData.startDate = data.date;
        }

        // Sync times: time entry startTime/endTime -> task startTime/endTime
        // Convert HH:MM:SS to HH:MM format for task
        if (data.startTime !== undefined) {
            taskUpdateData.startTime = data.startTime
                ? data.startTime.substring(0, 5)
                : null;
        }

        if (data.endTime !== undefined) {
            taskUpdateData.endTime = data.endTime
                ? data.endTime.substring(0, 5)
                : null;
        }

        // Only update task if we have data to update
        if (Object.keys(taskUpdateData).length > 0) {
            await db
                .update(taskTable)
                .set(taskUpdateData)
                .where(eq(taskTable.id, taskIdToSync));
        }
    }

    // The worker re-reads the entry and converts kind=update into a delete
    // when it observes isUnscheduled=true on the row, so we don't need to
    // pre-classify the transition here.
    try {
        await enqueueGoogleCalendarPush({
            kind: "update",
            entryId: data.id,
        });
    } catch (err) {
        console.error("[google-calendar] enqueue update failed:", err);
    }

    return { id: data.id };
}

export async function softDeleteTimeEntry(
    id: string,
    requestingUserId: string,
    isAdmin: boolean
) {
    const [existingEntry] = await db
        .select({
            id: timeEntryTable.id,
            userId: timeEntryTable.userId,
            googleEventId: timeEntryTable.googleEventId,
            googleCalendarId: timeEntryTable.googleCalendarId,
        })
        .from(timeEntryTable)
        .where(eq(timeEntryTable.id, id));

    if (!existingEntry) {
        throw new Error("Time entry not found!");
    }

    if (!isAdmin && existingEntry.userId !== requestingUserId) {
        throw new Error("You can only delete your own time entries.");
    }

    await db
        .update(timeEntryTable)
        .set({ isDeleted: true })
        .where(eq(timeEntryTable.id, id));

    try {
        await enqueueGoogleCalendarPush({
            kind: "delete",
            entryId: id,
            googleEventId: existingEntry.googleEventId ?? undefined,
            googleCalendarId: existingEntry.googleCalendarId ?? undefined,
        });
    } catch (err) {
        console.error("[google-calendar] enqueue delete failed:", err);
    }

    return { id };
}
