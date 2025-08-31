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
        endTime: new Date(data.endTime).toISOString(),
        startTime: new Date(data.startTime).toISOString(),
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

export async function getAllTimeEnteriesOfUser(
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
        .select()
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

    const enteries = await query;

    const totalProjectsCount = await getTotalCount({
        table: timeEntryTable,
        where: defaultWhere,
    });

    return {
        enteries,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount: totalProjectsCount,
        }),
    };
}
