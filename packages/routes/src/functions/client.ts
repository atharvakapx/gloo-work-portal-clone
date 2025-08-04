import { db } from "@gloo-work-portal/db";
import { clientTable, users } from "@gloo-work-portal/db/schemas";
import type { NewClient } from "@gloo-work-portal/db/types";
import type { ApiPaginationParams } from "@gloo-work-portal/types/api";
import type {
    CreateClientSchema,
    UpdateClientSchema,
} from "@gloo-work-portal/validators/client";
import { count, eq } from "drizzle-orm";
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

export async function getAllClients(paginationParams: ApiPaginationParams) {
    const [{ totalClientsCount }] = await db
        .select({ totalClientsCount: count(clientTable.id) })
        .from(clientTable);

    const clients = await db
        .select(getClientSelect())
        .from(clientTable)
        .innerJoin(users, eq(clientTable.createdAt, users.id))
        .limit(paginationParams.limit)
        .offset(paginationParams.offset);

    return {
        clients,
        ...getPaginationMetadata({
            paginationParams,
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
        .set(clientTable)
        .where(eq(clientTable.id, data.id));

    return data.id;
}
