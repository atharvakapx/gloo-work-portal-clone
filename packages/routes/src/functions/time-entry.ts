import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    clientTable,
    projectTable,
    recurrencePatternTable,
    timeEntryTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewTimeEntry } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type { CreateTimeEntrySchema } from "@gloo-work-portal/validators/time-entry";
import { SQL, and, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";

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
        name: {
            id: clientTable.id,
            name: clientTable.name,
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
        .leftJoin(
            recurrencePatternTable,
            eq(timeEntryTable.recurrencePatternId, recurrencePatternTable.id)
        )
        .where(defaultWhere)
        .limit(params.limit)
        .offset(params.offset);

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const entries = await query;

    const totalProjectsCount = await getTotalCount({
        table: timeEntryTable,
        where: defaultWhere,
    });

    return {
        entries,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount: totalProjectsCount,
        }),
    };
}
