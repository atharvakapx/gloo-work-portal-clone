import { db } from "@gloo-work-portal/db";
import {
    clientTable,
    projectTable,
    quotationServiceTable,
    quotationTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewQuotation,
    NewQuotationService,
} from "@gloo-work-portal/db/types";
import type { CreateQuotationSchema } from "@gloo-work-portal/validators/quotation";
import { eq } from "drizzle-orm";

function getQuotationSelect() {
    return {
        id: quotationTable.id,
        totalCost: quotationTable.totalCost,
        totalExternalCosts: quotationTable.totalExternalCosts,
        pricingType: quotationTable.pricingType,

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
    const [project] = await db
        .select({ id: projectTable.id, clientId: projectTable.clientId })
        .from(projectTable)
        .where(eq(projectTable.id, data.projectId));

    if (!project) {
        throw new Error("Project not found!");
    }

    const quotationData: NewQuotation = {
        createdBy: data.createdBy,
        clientId: project.clientId,
        projectId: data.projectId,
        pricingType: data.pricingType,
        totalCost: data.totalCost.toFixed(2),
        totalExternalCosts: data.totalExternalCosts
            ? data.totalExternalCosts.toFixed(2)
            : null,
    };

    const quotation = await db.transaction(async (tx) => {
        const [quotation] = await tx
            .insert(quotationTable)
            .values(quotationData)
            .returning({
                id: quotationTable.id,
            });

        const quotationServices: NewQuotationService[] = data.services.map(
            (s) => ({
                quotationId: quotation.id,
                serviceId: s.serviceId,
            })
        );

        await tx.insert(quotationServiceTable).values(quotationServices);

        return quotation;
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
