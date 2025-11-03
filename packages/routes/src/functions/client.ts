import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import { clientTable, users } from "@gloo-work-portal/db/schemas";
import type { NewClient } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateClientSchema,
    UpdateClientSchema,
} from "@gloo-work-portal/validators/client";
import { SQL, and, eq, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["name", "email", "createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["name", "email"];

function getClientSelect() {
    return {
        id: clientTable.id,
        type: clientTable.type,
        phone: clientTable.phone,
        description: clientTable.description,
        email: clientTable.email,
        name: clientTable.name,
        address: clientTable.address,
        isActive: clientTable.isActive,
        notes: clientTable.notes,
        website: clientTable.website,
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
    const [client] = await db
        .insert(clientTable)
        .values({
            createdBy: data.submittedBy,
            name: data.name,
            type: data.type,
            address: data.address,
            isActive: data.isActive,
            email: data.email,
            notes: data.notes,
            description: data.description,
            phone: data.phone,
            website: data.website,
            additionalLinks: data.additionalLinks,
        })
        .returning({
            id: clientTable.id,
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

    const totalClientsCount = await getTotalCount({
        table: clientTable,
        where: defaultWhere,
    });

    return {
        clients,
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

    return client;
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
        name,
        description,
        phone,
        type,
        address,
        email,
        isActive,
        notes,
        website,
        additionalLinks,
    } = data;

    const clientData: Partial<NewClient> = {
        name,
        address,
        description,
        email,
        isActive,
        notes,
        website,
        phone,
        additionalLinks,
    };

    if (type) {
        clientData.type = type;
    }

    await db
        .update(clientTable)
        .set(clientData)
        .where(eq(clientTable.id, data.id));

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

    await db
        .update(clientTable)
        .set({ isDeleted: true })
        .where(eq(clientTable.id, id));

    return id;
}

export async function searchClientsByName(query: string) {
    const trimmedQuery = query.trim();

    // If query is empty, return any 20 clients
    if (!trimmedQuery) {
        return await db
            .select({
                id: clientTable.id,
                name: clientTable.name,
            })
            .from(clientTable)
            .orderBy(clientTable.createdAt)
            .limit(20);
    }

    const tsQuery = trimmedQuery.toLowerCase() + ":*";

    const clients = await db
        .select({
            id: clientTable.id,
            name: clientTable.name,
        })
        .from(clientTable)
        .where(
            sql`
              to_tsvector('english', ${clientTable.name}) 
              @@ to_tsquery('english', ${tsQuery})
              OR ${clientTable.name} ILIKE ${"%" + trimmedQuery + "%"}
            `
        )
        .limit(6);

    return clients;
}
