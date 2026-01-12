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
import { SQL, and, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";
import { getBusyTimeFromGoogleCalendar } from "./calendar";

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
        status: timeEntryTable.status,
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
        },
        lead: {
            id: leadTable.id,
            projectName: leadTable.projectName,
            companyName: leadTable.companyName,
        },
    };
}

export async function createTimeEntry(
    data: CreateTimeEntrySchema & { submittedBy: string }
) {
    const [existingUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, data.userId));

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
        endTime: data.endTime,
        startTime: data.startTime,
        date: new Date(data.date).toISOString(),
        title: data.title,
        userId: data.userId,
        allDay: data.allDay,
        clientId: data.clientId,
        color: data.color,
        description: data.description,
        hourlyRate: data.hourlyRate?.toFixed(2),
        isBillable: data.isBillable,
        isHighPriority: data.isHighPriority,
        notes: data.notes,
        additionalLinks: data.additionalLinks,
        location: data.location,
        status: data.status,
        type: data.type,
        timezone: data.timezone,
        originalDate: data.originalDate
            ? new Date(data.originalDate).toDateString()
            : undefined,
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

    let defaultWhere = eq(timeEntryTable.userId, userId);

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
        })
        .from(timeEntryTable)
        .where(eq(timeEntryTable.id, data.id));

    if (!existingEntry) {
        throw new Error("Time entry not found!");
    }

    const entryData: Partial<NewTimeEntry> = {};

    // Core
    if (data.title) entryData.title = data.title;
    if (data.description) entryData.description = data.description;
    if (data.type) entryData.type = data.type;
    if (data.status) entryData.status = data.status;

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
    if (data.date) entryData.date = new Date(data.date).toISOString();
    if (data.startTime) entryData.startTime = data.startTime;
    if (data.endTime) entryData.endTime = data.endTime;
    if (data.timezone) entryData.timezone = data.timezone;
    if (data.allDay !== undefined) entryData.allDay = data.allDay;

    // Duration
    if (data.durationInHours)
        entryData.durationInHours = data.durationInHours.toString();

    // Classification
    if (data.category) entryData.category = data.category;
    if (data.isBillable !== undefined) entryData.isBillable = data.isBillable;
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

    if (data.originalDate)
        entryData.originalDate = new Date(data.originalDate).toISOString();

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

    return { id: data.id };
}
