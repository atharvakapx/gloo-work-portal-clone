import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import { leadTable, uploadTable, users } from "@gloo-work-portal/db/schemas";
import type { NewLead } from "@gloo-work-portal/db/types";
import { storage } from "@gloo-work-portal/services/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateLeadSchema,
    UpdateLeadSchema,
} from "@gloo-work-portal/validators/lead";
import { eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["title", "createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["title"];

function getLeadSelect() {
    return {
        id: leadTable.id,
        companyName: leadTable.companyName,
        companyUrl: leadTable.companyUrl,
        confidence: leadTable.confidence,
        contactEmail: leadTable.contactEmail,
        contactName: leadTable.contactName,
        estimatedCloseDate: leadTable.estimatedCloseDate,
        estimatedValue: leadTable.estimatedValue,
        priority: leadTable.priority,
        status: leadTable.status,
        type: leadTable.type,
        estimatedCost: leadTable.estimatedCost,
        createdBy: {
            id: alias(users, "created_by").id,
            name: alias(users, "created_by").name,
        },
        owner: {
            id: alias(users, "owner").id,
            name: alias(users, "owner").name,
        },
        file: {
            id: uploadTable.id,
            key: uploadTable.key,
            isPublic: uploadTable.isPublic,
            url: sql`null`,
        },
    };
}

export async function createLead(
    data: CreateLeadSchema & { submittedBy: string }
) {
    const [owner] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, data.ownerId));

    if (!owner) {
        throw new Error("Owner doesn't exist!");
    }

    const leadData: NewLead = {
        estimatedCost: data.estimatedCost.toFixed(2),
        estimatedValue: data.estimatedValue.toFixed(2),
        ownerId: data.ownerId,
        priority: data.priority,
        type: data.type,
        contactEmail: data.contactEmail,
        companyName: data.companyName,
        companyUrl: data.companyUrl,
        confidence: data.confidence,
        contactName: data.contactName,
        estimatedCloseDate: new Date(data.estimatedCloseDate).toISOString(),
        status: data.status,
        createdBy: data.submittedBy,
    };

    if (data.fileId) {
        const [upload] = await db
            .select({ key: uploadTable.key, isPublic: uploadTable.isPublic })
            .from(uploadTable)
            .where(eq(uploadTable.id, data.fileId));

        if (!upload) {
            throw new Error("Upload not found!");
        }

        const doesFileExist = await storage.doesFileExist({
            key: upload.key,
            isPublic: upload.isPublic,
        });

        if (!doesFileExist) {
            throw new Error("Upload not found!");
        }

        leadData.estimatedCostFileId = data.fileId;
    }

    const [lead] = await db.insert(leadTable).values(leadData).returning({
        id: leadTable.id,
    });

    return lead;
}

export async function getAllLeads(params: ApiParams) {
    const { sort, search } = params;

    const ownerTable = alias(users, "owner");
    const createdByTable = alias(users, "created_by");

    const query = db
        .select(getLeadSelect())
        .from(leadTable)
        .innerJoin(ownerTable, eq(leadTable.ownerId, ownerTable.id))
        .innerJoin(createdByTable, eq(leadTable.createdBy, createdByTable.id))
        .leftJoin(
            uploadTable,
            eq(uploadTable.id, leadTable.estimatedCostFileId)
        )
        .limit(params.limit)
        .offset(params.offset);

    const where = buildSearchQuery({
        table: leadTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    const sortingQuery = buildSortQuery({
        table: leadTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const leads = await query.where(where);

    const totalItemsCount = await getTotalCount({
        table: leadTable,
        where,
    });

    const leadsWithUrl = await Promise.all(
        leads.map(async (lead) => {
            if (!lead.file?.key) {
                return {
                    ...lead,
                    file: {
                        id: null,
                        key: null,
                        isPublic: null,
                        url: null,
                    },
                };
            }

            const url = await storage.getFileUrl({
                key: lead.file.key,
                isPublic: lead.file.isPublic,
            });

            return {
                ...lead,
                file: {
                    ...lead.file,
                    url,
                },
            };
        })
    );

    return {
        leads: leadsWithUrl,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getLeadById(id: string) {
    const ownerTable = alias(users, "owner");
    const createdByTable = alias(users, "created_by");

    const [lead] = await db
        .select(getLeadSelect())
        .from(leadTable)
        .innerJoin(ownerTable, eq(leadTable.ownerId, ownerTable.id))
        .innerJoin(createdByTable, eq(leadTable.createdBy, createdByTable.id))
        .leftJoin(
            uploadTable,
            eq(uploadTable.id, leadTable.estimatedCostFileId)
        )
        .where(eq(leadTable.id, id));

    if (!lead) {
        return null;
    }

    if (!lead.file?.key) {
        return {
            ...lead,
            file: {
                id: null,
                key: null,
                isPublic: null,
                url: null,
            },
        };
    }

    const fileUrl = await storage.getFileUrl({
        key: lead.file.key,
        isPublic: lead.file.isPublic,
    });

    return {
        ...lead,
        file: {
            ...lead.file,
            url: fileUrl,
        },
    };
}

export async function updateLead(data: UpdateLeadSchema & { id: string }) {
    // Check if lead exists
    const [existingLead] = await db
        .select({ id: leadTable.id })
        .from(leadTable)
        .where(eq(leadTable.id, data.id));

    if (!existingLead) {
        throw new Error("Lead not found!");
    }

    const { id, fileId, ...rest } = data;
    const leadData: Partial<NewLead> = {};

    (Object.entries(rest) as [keyof typeof leadData, unknown][]).forEach(
        ([key, value]) => {
            if (value !== undefined) {
                leadData[key] = value as never;
            }
        }
    );

    if (fileId) {
        const [upload] = await db
            .select({ key: uploadTable.key, isPublic: uploadTable.isPublic })
            .from(uploadTable)
            .where(eq(uploadTable.id, fileId));

        if (!upload) {
            throw new Error("Upload not found!");
        }

        const doesFileExist = await storage.doesFileExist({
            key: upload.key,
            isPublic: upload.isPublic,
        });

        if (!doesFileExist) {
            throw new Error("Upload not found!");
        }

        leadData.estimatedCostFileId = fileId;
    }

    // If no updatable fields are provided, skip DB write
    if (Object.keys(leadData).length === 0) {
        throw new Error("No valid fields to update.");
    }

    await db.update(leadTable).set(leadData).where(eq(leadTable.id, id));

    return data.id;
}
