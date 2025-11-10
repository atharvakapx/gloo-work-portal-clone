import { db } from "@gloo-work-portal/db";
import {
    clientTable,
    projectTable,
    quotationTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewQuotation } from "@gloo-work-portal/db/types";
import type { CreateQuotationSchema } from "@gloo-work-portal/validators/quotation";
import { eq } from "drizzle-orm";

function getQuotationSelect() {
    return {
        id: quotationTable.id,

        createdBy: {
            id: users.id,
            name: users.name,
        },
        client: {
            id: clientTable.id,
            name: clientTable.organizationName,
        },
        project: {
            id: projectTable.id,
            title: projectTable.title,
        },
    };
}

export async function createQuotation(
    data: CreateQuotationSchema & { createdBy: string }
) {
    const client = await db
        .select({ id: clientTable.id })
        .from(clientTable)
        .where(eq(clientTable.id, data.clientId));

    if (!client) {
        throw new Error("Client not found!");
    }

    const project = await db
        .select({ id: projectTable.id })
        .from(projectTable)
        .where(eq(projectTable.id, data.projectId));

    if (!project) {
        throw new Error("Project not found!");
    }

    const quotationData: NewQuotation = {
        createdBy: data.createdBy,
        clientId: data.clientId,
        projectId: data.projectId,
    };

    const [quotation] = await db
        .insert(quotationTable)
        .values(quotationData)
        .returning({
            id: quotationTable.id,
        });

    return quotation;
}

export async function getQuotationById(id: string) {
    const [quotation] = await db
        .select(getQuotationSelect())
        .from(quotationTable)
        .where(eq(quotationTable.id, id));

    return quotation;
}
