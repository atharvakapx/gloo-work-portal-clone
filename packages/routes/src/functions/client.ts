import { db } from "@gloo-work-portal/db";
import { clientTable, users } from "@gloo-work-portal/db/schemas";
import type { NewClient } from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateClientSchema,
    UpdateClientSchema,
} from "@gloo-work-portal/validators/client";
import { asc, count, desc, eq, like, type AnyColumn } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";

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
        })
        .returning({
            id: clientTable.id,
        });

    return client;
}

export async function getAllClients(params: ApiParams) {
    const { sort, search } = params;

    const [{ totalClientsCount }] = await db
        .select({ totalClientsCount: count(clientTable.id) })
        .from(clientTable);

    const query = db
        .select(getClientSelect())
        .from(clientTable)
        .innerJoin(users, eq(clientTable.createdBy, users.id))
        .limit(params.limit)
        .offset(params.offset);

    if (sort.by && sort.value) {
        const sortBy = clientTable[
            sort.by as keyof typeof clientTable
        ] as AnyColumn;

        query.orderBy(sort.value === "asc" ? asc(sortBy) : desc(sortBy));
    }

    if (search?.by && search?.value) {
        type ClientTableColumnName = keyof typeof clientTable._.columns;

        const column = clientTable[
            search.by as ClientTableColumnName
        ] as AnyPgColumn;

        query.where(like(column, `%${search.value}%`));
    }

    const clients = await query;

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
        .where(eq(clientTable.id, id));

    return client;
}

export async function updateClient(data: UpdateClientSchema & { id: string }) {
    const [existingClient] = await db
        .select({ id: clientTable.id })
        .from(clientTable)
        .where(eq(clientTable.id, data.id));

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
