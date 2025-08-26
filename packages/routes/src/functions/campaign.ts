import { db } from "@gloo-work-portal/db";
import {
    campaignFileTable,
    campaignTable,
    clientTable,
    projectTable,
    uploadTable,
} from "@gloo-work-portal/db/schemas";
import type { NewCampaign } from "@gloo-work-portal/db/types";
import { storage } from "@gloo-work-portal/services/storage";
import type { CreateCampaignSchema } from "@gloo-work-portal/validators/campaign";
import { eq, sql } from "drizzle-orm";

const ALLOWED_SORT_COLUMNS = ["title", "createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["title"];

function getCampaignSelect() {
    return {
        id: campaignTable.id,
        billedAmount: campaignTable.billedAmount,
        billingStatus: campaignTable.billingStatus,
        endDate: campaignTable.endDate,
        poofProfitAmount: campaignTable.poofProfitAmount,
        poofProfitType: campaignTable.poofProfitType,
        spentAmount: campaignTable.spentAmount,
        startDate: campaignTable.startDate,
        status: campaignTable.status,
        project: {
            id: projectTable.id,
            title: projectTable.title,
        },
        client: {
            id: clientTable.id,
            name: clientTable.name,
        },
        file: {
            id: uploadTable.id,
            key: uploadTable.key,
            isPublic: uploadTable.isPublic,
            url: sql`null`,
        },
    };
}

export async function createCampaign(data: CreateCampaignSchema) {
    const [client] = await db
        .select({ id: clientTable.id })
        .from(clientTable)
        .where(eq(clientTable.id, data.clientId));

    if (!client) {
        throw new Error("Client doesn't exist!");
    }

    const [project] = await db
        .select({ id: projectTable.id })
        .from(projectTable)
        .where(eq(projectTable.id, data.projectId));

    if (!project) {
        throw new Error("Project doesn't exist!");
    }

    const campaignData: NewCampaign = {
        clientId: data.clientId,
        projectId: data.projectId,
        endDate: new Date(data.endDate).toISOString(),
        startDate: new Date(data.startDate).toISOString(),
        billedAmount: data.billedAmount.toFixed(2),
        poofProfitAmount: data.poofProfitAmount.toFixed(2),
        poofProfitType: data.poofProfitType,
        billingStatus: data.billingStatus,
        spentAmount: data.spentAmount.toFixed(2),
        status: data.status,
    };

    const campaign = await db.transaction(async (tx) => {
        const [campaign] = await tx
            .insert(campaignTable)
            .values(campaignData)
            .returning({
                id: campaignTable.id,
            });

        if (data.fileId) {
            const [upload] = await db
                .select({
                    key: uploadTable.key,
                    isPublic: uploadTable.isPublic,
                })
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

            await tx.insert(campaignFileTable).values({
                fileId: data.fileId,
                campaignId: campaign.id,
            });
        }

        return campaign;
    });

    return campaign;
}

// export async function getAllLeads(params: ApiParams) {
//     const { sort, search } = params;

//     const ownerTable = alias(users, "owner");
//     const createdByTable = alias(users, "created_by");

//     const query = db
//         .select(getLeadSelect())
//         .from(leadTable)
//         .innerJoin(ownerTable, eq(leadTable.ownerId, ownerTable.id))
//         .innerJoin(createdByTable, eq(leadTable.createdBy, createdByTable.id))
//         .leftJoin(
//             uploadTable,
//             eq(uploadTable.id, leadTable.estimatedCostFileId)
//         )
//         .limit(params.limit)
//         .offset(params.offset);

//     const where = buildSearchQuery({
//         table: leadTable,
//         search,
//         searchColumns: ALLOWED_SEARCH_COLUMNS,
//     });

//     const sortingQuery = buildSortQuery({
//         table: leadTable,
//         sort,
//         sortColumns: ALLOWED_SORT_COLUMNS,
//     });

//     if (sortingQuery) {
//         query.orderBy(sortingQuery);
//     }

//     const leads = await query.where(where);

//     const totalItemsCount = await getTotalCount({
//         table: leadTable,
//         where,
//     });

//     const leadsWithUrl = await Promise.all(
//         leads.map(async (lead) => {
//             if (!lead.file?.key) {
//                 return {
//                     ...lead,
//                     file: {
//                         id: null,
//                         key: null,
//                         isPublic: null,
//                         url: null,
//                     },
//                 };
//             }

//             const url = await storage.getFileUrl({
//                 key: lead.file.key,
//                 isPublic: lead.file.isPublic,
//             });

//             return {
//                 ...lead,
//                 file: {
//                     ...lead.file,
//                     url,
//                 },
//             };
//         })
//     );

//     return {
//         leads: leadsWithUrl,
//         ...getPaginationMetadata({
//             paginationParams: params,
//             totalItemsCount,
//         }),
//     };
// }

// export async function getLeadById(id: string) {
//     const ownerTable = alias(users, "owner");
//     const createdByTable = alias(users, "created_by");

//     const [lead] = await db
//         .select(getLeadSelect())
//         .from(leadTable)
//         .innerJoin(ownerTable, eq(leadTable.ownerId, ownerTable.id))
//         .innerJoin(createdByTable, eq(leadTable.createdBy, createdByTable.id))
//         .leftJoin(
//             uploadTable,
//             eq(uploadTable.id, leadTable.estimatedCostFileId)
//         )
//         .where(eq(leadTable.id, id));

//     if (!lead) {
//         return null;
//     }

//     if (!lead.file?.key) {
//         return {
//             ...lead,
//             file: {
//                 id: null,
//                 key: null,
//                 isPublic: null,
//                 url: null,
//             },
//         };
//     }

//     const fileUrl = await storage.getFileUrl({
//         key: lead.file.key,
//         isPublic: lead.file.isPublic,
//     });

//     return {
//         ...lead,
//         file: {
//             ...lead.file,
//             url: fileUrl,
//         },
//     };
// }

// export async function updateLead(data: UpdateLeadSchema & { id: string }) {
//     // Check if lead exists
//     const [existingLead] = await db
//         .select({ id: leadTable.id })
//         .from(leadTable)
//         .where(eq(leadTable.id, data.id));

//     if (!existingLead) {
//         throw new Error("Lead not found!");
//     }

//     const { id, fileId, ...rest } = data;
//     const leadData: Partial<NewLead> = {};

//     (Object.entries(rest) as [keyof typeof leadData, unknown][]).forEach(
//         ([key, value]) => {
//             if (value !== undefined) {
//                 leadData[key] = value as never;
//             }
//         }
//     );

//     if (fileId) {
//         const [upload] = await db
//             .select({ key: uploadTable.key, isPublic: uploadTable.isPublic })
//             .from(uploadTable)
//             .where(eq(uploadTable.id, fileId));

//         if (!upload) {
//             throw new Error("Upload not found!");
//         }

//         const doesFileExist = await storage.doesFileExist({
//             key: upload.key,
//             isPublic: upload.isPublic,
//         });

//         if (!doesFileExist) {
//             throw new Error("Upload not found!");
//         }

//         leadData.estimatedCostFileId = fileId;
//     }

//     // If no updatable fields are provided, skip DB write
//     if (Object.keys(leadData).length === 0) {
//         throw new Error("No valid fields to update.");
//     }

//     await db.update(leadTable).set(leadData).where(eq(leadTable.id, id));

//     return data.id;
// }

// export async function getLeadAnalyitcs() {
//     // 1. Basic aggregates
//     const [{ totalLeads, avgLeadValue, newBusinessValue }] = await db
//         .select({
//             totalLeads: sql<number>`COUNT(*)`,
//             avgLeadValue: sql<string>`
//             COALESCE(CAST(AVG(${leadTable.estimatedValue}) AS numeric(10,2)), 0)
//           `,
//             newBusinessValue: sql<string>`
//           COALESCE(CAST(SUM(${leadTable.estimatedValue} * ${leadTable.confidence} / 100) AS numeric(10,2)), 0)
//         `,
//         })
//         .from(leadTable);

//     // 2. Grouped counts by status
//     const statusRows = await db
//         .select({
//             status: leadTable.status,
//             count: sql<number>`COUNT(*)`,
//         })
//         .from(leadTable)
//         .groupBy(leadTable.status);

//     // 3. Grouped counts by priority
//     const priorityRows = await db
//         .select({
//             priority: leadTable.priority,
//             count: sql<number>`COUNT(*)`,
//         })
//         .from(leadTable)
//         .groupBy(leadTable.priority);

//     // 4. Grouped sums by type
//     const typeRows = await db
//         .select({
//             type: leadTable.type,
//             value: sql<string>`COALESCE(SUM(${leadTable.estimatedValue}), 0)`,
//         })
//         .from(leadTable)
//         .groupBy(leadTable.type);

//     // --- Map results with fallbacks ---
//     const byStatus: Record<string, { totalCount: number; percent: string }> =
//         {};
//     Object.values(LEAD_STATUS).forEach((status) => {
//         const row = statusRows.find((s) => s.status === status);
//         const count = row?.count ?? 0;
//         const percent = totalLeads
//             ? ((count / totalLeads) * 100).toFixed(2)
//             : "0.00";
//         byStatus[status] = { totalCount: count, percent };
//     });

//     const priority: Record<string, number> = {};
//     Object.values(LEAD_PRIORITY).forEach((p) => {
//         const row = priorityRows.find((r) => r.priority === p);
//         priority[p] = row?.count ?? 0;
//     });

//     const types: Record<string, string> = {};
//     Object.values(LEAD_TYPE).forEach((t) => {
//         const row = typeRows.find((r) => r.type === t);
//         types[t] = row?.value ?? "0.00";
//     });

//     return {
//         totalActiveLeads: totalLeads,
//         avgLeadValue: avgLeadValue ?? "0.00",
//         totalLeadsValue: newBusinessValue ?? "0.00",
//         byStatus,
//         priority,
//         types,
//     } as GetLeadAnalyticsApiResponse["result"];
// }
