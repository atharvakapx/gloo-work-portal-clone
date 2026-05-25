import type { Client } from "@gloo-work-portal/api-types";
import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { NOTIFICATION_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    clientContactsTable,
    clientTable,
    projectTable,
    taskTable,
    timeEntryTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewClient } from "@gloo-work-portal/db/types";
import { notificationService } from "@gloo-work-portal/notifications";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateClientSchema,
    UpdateClientSchema,
} from "@gloo-work-portal/validators/client";
import { SQL, and, eq, inArray, or, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["name", "email", "createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["organizationName"];

function getClientContactSelect() {
    return {
        name: clientContactsTable.name,
        email: clientContactsTable.email,
        isPrimary: clientContactsTable.isPrimary,
        clientId: clientContactsTable.clientId,
    };
}

function getClientSelect() {
    return {
        id: clientTable.id,
        type: clientTable.type,
        phone: clientTable.phone,
        description: clientTable.description,
        address: clientTable.address,
        isActive: clientTable.isActive,
        notes: clientTable.notes,
        website: clientTable.website,
        organizationName: clientTable.organizationName,
        additionalLinks: clientTable.additionalLinks,
        createdBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function createClient(
    data: CreateClientSchema & { submittedBy: string }
) {
    const client = await db.transaction(async (tx) => {
        const [client] = await tx
            .insert(clientTable)
            .values({
                createdBy: data.submittedBy,
                type: data.type,
                address: data.address,
                isActive: data.isActive,
                notes: data.notes,
                description: data.description,
                phone: data.phone,
                website: data.website,
                additionalLinks: data.additionalLinks,
                organizationName: data.organizationName,
            })
            .returning({
                id: clientTable.id,
            });

        const clientContacts = data.clientContacts.map((contact) => ({
            ...contact,
            clientId: client.id,
        }));

        await tx.insert(clientContactsTable).values(clientContacts);

        return client;
    });

    const clientEmails = data.clientContacts
        .map((c) => c.email)
        .filter((email): email is string => Boolean(email));

    await notificationService.sendToEmails(clientEmails, {
        title: "Your Organization Has Been Registered with Gloo",
        type: NOTIFICATION_TYPES.CLIENTS.CLIENT_CREATED,
        description: `You’ve been listed as a contact for ${data.organizationName}. Gloo has set up your organization in our system as part of our onboarding process.`,
        priority: "high",
    });

    return client;
}

export async function getAllClients(params: ApiParams) {
    const { sort, search } = params;

    const query = db
        .select(getClientSelect())
        .from(clientTable)
        .innerJoin(users, eq(clientTable.createdBy, users.id))
        .limit(params.limit)
        .offset(params.offset);

    let defaultWhere = eq(clientTable.isDeleted, false);

    const searchWhere = buildSearchQuery({
        table: clientTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }
    const sortingQuery = buildSortQuery({
        table: clientTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const clients = await query.where(defaultWhere);

    const result: Client[] = [];

    for (const client of clients) {
        const contacts = await db
            .select(getClientContactSelect())
            .from(clientContactsTable)
            .where(eq(clientContactsTable.clientId, client.id));

        result.push({ ...client, clientContacts: contacts });
    }

    const totalClientsCount = await getTotalCount({
        table: clientTable,
        where: defaultWhere,
    });

    return {
        clients: result,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount: totalClientsCount,
        }),
    };
}

export async function getClientById(id: string) {
    const [client] = await db
        .select(getClientSelect())
        .from(clientTable)
        .innerJoin(users, eq(clientTable.createdBy, users.id))
        .where(and(eq(clientTable.id, id), eq(clientTable.isDeleted, false)));

    if (!client) {
        throw new Error("Client not found!");
    }

    const contacts = await db
        .select(getClientContactSelect())
        .from(clientContactsTable)
        .where(eq(clientContactsTable.clientId, id));

    return { ...client, clientContacts: contacts } satisfies Client;
}

export async function updateClient(data: UpdateClientSchema & { id: string }) {
    const [existingClient] = await db
        .select({ id: clientTable.id })
        .from(clientTable)
        .where(
            and(eq(clientTable.id, data.id), eq(clientTable.isDeleted, false))
        );

    if (!existingClient) {
        throw new Error("Client not found!");
    }

    const {
        description,
        phone,
        type,
        address,
        isActive,
        notes,
        website,
        additionalLinks,
        organizationName,
        clientContacts,
    } = data;

    const clientData: Partial<NewClient> = {};

    if (organizationName !== undefined)
        clientData.organizationName = organizationName;

    if (type !== undefined) clientData.type = type;

    if (phone !== undefined) clientData.phone = phone;

    if (description !== undefined) clientData.description = description;

    if (address !== undefined) clientData.address = address;

    if (isActive !== undefined) clientData.isActive = isActive;

    if (notes !== undefined) clientData.notes = notes;

    if (website !== undefined) clientData.website = website;

    if (additionalLinks !== undefined)
        clientData.additionalLinks = additionalLinks;

    await db.transaction(async (tx) => {
        if (clientContacts) {
            await tx
                .delete(clientContactsTable)
                .where(eq(clientContactsTable.clientId, data.id));

            await tx.insert(clientContactsTable).values(
                clientContacts.map((contact) => ({
                    ...contact,
                    clientId: data.id,
                }))
            );
        }

        await tx
            .update(clientTable)
            .set(clientData)
            .where(eq(clientTable.id, data.id));
    });

    return data.id;
}

export async function deleteClient(id: string) {
    const [existingClient] = await db
        .select({ id: clientTable.id })
        .from(clientTable)
        .where(and(eq(clientTable.id, id), eq(clientTable.isDeleted, false)));

    if (!existingClient) {
        throw new Error("Client not found!");
    }

    // Cascade to every project under this client, every task on those projects
    // (parents and subtasks share the same projectId), and every time entry
    // logged against the client or any of its projects. Without this, deleted
    // clients leak orphaned projects/tasks/hours into dashboards.
    await db.transaction(async (trx) => {
        const projectsForClient = await trx
            .select({ id: projectTable.id })
            .from(projectTable)
            .where(
                and(
                    eq(projectTable.clientId, id),
                    eq(projectTable.isDeleted, false)
                )
            );
        const projectIds = projectsForClient.map((p) => p.id);

        await trx
            .update(clientTable)
            .set({ isDeleted: true })
            .where(eq(clientTable.id, id));

        if (projectIds.length > 0) {
            await trx
                .update(projectTable)
                .set({ isDeleted: true })
                .where(inArray(projectTable.id, projectIds));

            await trx
                .update(taskTable)
                .set({ isDeleted: true })
                .where(
                    and(
                        inArray(taskTable.projectId, projectIds),
                        eq(taskTable.isDeleted, false)
                    )
                );
        }

        await trx
            .update(timeEntryTable)
            .set({ isDeleted: true })
            .where(
                and(
                    or(
                        eq(timeEntryTable.clientId, id),
                        projectIds.length > 0
                            ? inArray(timeEntryTable.projectId, projectIds)
                            : sql`false`
                    ),
                    eq(timeEntryTable.isDeleted, false)
                )
            );
    });

    return id;
}

export async function searchClientsByOrganizationName(query: string) {
    const trimmedQuery = query.trim();

    // If query is empty, return any 20 clients
    if (!trimmedQuery) {
        return await db
            .select({
                id: clientTable.id,
                name: clientTable.organizationName,
            })
            .from(clientTable)
            .orderBy(clientTable.createdAt)
            .limit(20);
    }

    const clients = await db
        .select({
            id: clientTable.id,
            name: clientTable.organizationName,
        })
        .from(clientTable)
        .where(
            sql`(
              to_tsvector('english', ${clientTable.organizationName})
              @@ plainto_tsquery('english', ${trimmedQuery})
              OR ${clientTable.organizationName} ILIKE ${"%" + trimmedQuery + "%"}
            )`
        )
        .limit(6);

    return clients;
}
