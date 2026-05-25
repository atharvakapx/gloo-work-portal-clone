import type { GetLeadAnalyticsApiResponse } from "@gloo-work-portal/api-types";
import {
    buildFilterQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    LEAD_CLASSIFICATION,
    LEAD_STATUS,
    LEAD_TYPE,
    NOTIFICATION_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    leadLogsTable,
    leadTable,
    timeEntryTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewLead } from "@gloo-work-portal/db/types";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/notifications";
import { storage } from "@gloo-work-portal/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateLeadSchema,
    UpdateLeadSchema,
} from "@gloo-work-portal/validators/lead";
import {
    SQL,
    and,
    desc,
    eq,
    ilike,
    inArray,
    isNotNull,
    or,
    sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = [
    "title",
    "createdAt",
    "confidence",
    "estimatedValue",
    "estimatedCloseDate",
];

const ALLOWED_FILTER_COLUMNS = [
    "createdAt",
    "wonAt",
    "estimatedCloseDate",
    "status",
    "classification",
    "type",
    "confidence",
    "estimatedValue",
    "estimatedCost",
];

function getLeadSelect() {
    return {
        id: leadTable.id,
        additionalLinks: leadTable.additionalLinks,
        companyName: leadTable.companyName,
        projectName: leadTable.projectName,
        companyUrl: leadTable.companyUrl,
        createdAt: leadTable.createdAt,
        wonAt: leadTable.wonAt,
        confidence: leadTable.confidence,
        contactEmail: leadTable.contactEmail,
        contactName: leadTable.contactName,
        estimatedCloseDate: leadTable.estimatedCloseDate,
        estimatedValue: leadTable.estimatedValue,
        classification: leadTable.classification,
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

function getLeadLogSelect() {
    return {
        id: leadLogsTable.id,
        statusFrom: leadLogsTable.statusFrom,
        statusTo: leadLogsTable.statusTo,
        createdAt: leadLogsTable.createdAt,
        changedBy: {
            id: users.id,
            name: users.name,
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
        ownerId: data.ownerId,
        classification: data.classification,
        type: data.type,
        contactEmail: data.contactEmail,
        companyName: data.companyName,
        companyUrl: data.companyUrl,
        confidence: data.confidence,
        contactName: data.contactName,
        estimatedCloseDate: new Date(data.estimatedCloseDate).toISOString(),
        status: data.status,
        createdBy: data.submittedBy,
        additionalLinks: data.additionalLinks,
        projectName: data.projectName,
        estimatedCost: data.estimatedCost
            ? data.estimatedCost.toFixed(2)
            : null,
        estimatedValue: data.estimatedValue
            ? data.estimatedValue.toFixed(2)
            : null,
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

    // Notify the owner if they're not the creator
    if (data.ownerId !== data.submittedBy) {
        const leadTitle = data.projectName || data.companyName || "A lead";

        await notificationService.sendToUser(data.ownerId, {
            type: NOTIFICATION_TYPES.LEADS.LEAD_ASSIGNED,
            title: "Lead Assigned to You",
            description: `Lead "${leadTitle}" has been assigned to you.`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/leads`,
            priority: "high",
        });
    }

    return lead;
}

export async function getAllLeads(
    params: ApiParams,
    options?: { createdBy?: string }
) {
    const { sort, search, filter } = params;

    const ownerTable = alias(users, "owner");
    const createdByTable = alias(users, "created_by");

    let defaultWhere = and(
        eq(leadTable.isDeleted, false),
        options?.createdBy
            ? eq(leadTable.createdBy, options.createdBy)
            : undefined
    ) as SQL<unknown>;

    const query = db
        .select(getLeadSelect())
        .from(leadTable)
        .innerJoin(ownerTable, eq(leadTable.ownerId, ownerTable.id))
        .innerJoin(createdByTable, eq(leadTable.createdBy, createdByTable.id))
        .leftJoin(
            uploadTable,
            eq(uploadTable.id, leadTable.estimatedCostFileId)
        );

    // Apply pagination only if limit > 0 (use limit=0 to get all results for kanban)
    if (params.limit && params.limit > 0) {
        query.limit(params.limit).offset(params.offset);
    }

    // Build custom multi-field search for project name and company name
    const searchWhere = search?.value
        ? or(
              ilike(leadTable.projectName, `%${search.value}%`),
              ilike(leadTable.companyName, `%${search.value}%`)
          )
        : undefined;

    const sortingQuery = buildSortQuery({
        table: leadTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    // Build filter query
    const filterWhere = buildFilterQuery({
        table: leadTable,
        filter,
        filterColumns: ALLOWED_FILTER_COLUMNS,
    });

    // Combine all where conditions with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    if (filterWhere) {
        defaultWhere = and(defaultWhere, filterWhere) as SQL<unknown>;
    }

    const leads = await query.where(defaultWhere);

    const totalItemsCount = await getTotalCount({
        table: leadTable,
        where: defaultWhere,
    });

    const leadsWithUrl = await Promise.all(
        leads.map(async (lead) => {
            if (!lead.file || !lead.file.key) {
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
        .where(and(eq(leadTable.id, id), eq(leadTable.isDeleted, false)));

    if (!lead) {
        return null;
    }

    const logs = await db
        .select(getLeadLogSelect())
        .from(leadLogsTable)
        .innerJoin(users, eq(leadLogsTable.changedBy, users.id))
        .where(eq(leadLogsTable.leadId, id))
        .orderBy(desc(leadLogsTable.createdAt));

    if (!lead.file?.key) {
        return {
            ...lead,
            file: {
                id: null,
                key: null,
                isPublic: null,
                url: null,
            },
            logs,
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
        logs,
    };
}

export async function updateLead(
    data: UpdateLeadSchema & { id: string },
    userId: string
) {
    // Check if lead exists and get current data
    const [existingLead] = await db
        .select({
            id: leadTable.id,
            ownerId: leadTable.ownerId,
            status: leadTable.status,
            projectName: leadTable.projectName,
            companyName: leadTable.companyName,
        })
        .from(leadTable)
        .where(and(eq(leadTable.id, data.id), eq(leadTable.isDeleted, false)));

    if (!existingLead) {
        throw new Error("Lead not found!");
    }

    const { id, fileId, status: statusTo, statusFrom, ...rest } = data;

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

    await db.transaction(async (tx) => {
        if (statusFrom && statusTo && statusFrom !== statusTo) {
            await tx.insert(leadLogsTable).values({
                leadId: id,
                statusFrom,
                statusTo,
                changedBy: userId,
            });

            leadData.status = statusTo;

            // --- Handle auto-logging of Won Date ---
            if (statusTo === LEAD_STATUS.WON) {
                leadData.wonAt = new Date(); // auto-log won date
            } else if (statusFrom === LEAD_STATUS.WON) {
                // Moved out of Won → clear wonDate
                leadData.wonAt = null;
            }
        }

        // If no updatable fields are provided, skip DB write
        if (Object.keys(leadData).length === 0) {
            throw new Error("No valid fields to update.");
        }

        await db.update(leadTable).set(leadData).where(eq(leadTable.id, id));
    });

    // Send notifications for important changes
    const leadTitle =
        existingLead.projectName || existingLead.companyName || "A lead";

    // Notify if owner changed
    if (data.ownerId && data.ownerId !== existingLead.ownerId) {
        await notificationService.sendToUser(data.ownerId, {
            type: NOTIFICATION_TYPES.LEADS.LEAD_ASSIGNED,
            title: "Lead Assigned to You",
            description: `Lead "${leadTitle}" has been assigned to you`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/leads`,
            priority: "high",
        });
    }

    // Notify owner if status changed
    if (
        statusFrom &&
        statusTo &&
        statusFrom !== statusTo &&
        existingLead.ownerId
    ) {
        await notificationService.sendToUser(existingLead.ownerId, {
            type: NOTIFICATION_TYPES.LEADS.LEAD_STATUS_CHANGED,
            title: "Lead Status Updated",
            description: `Lead "${leadTitle}" status changed from ${statusFrom} to ${statusTo}`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/leads`,
            priority: "medium",
        });
    }

    return data.id;
}

export async function getLeadAnalytics(params?: ApiParams) {
    // Build base where condition
    let baseWhere = eq(leadTable.isDeleted, false);

    // Apply filters if provided
    if (params?.filter) {
        const filterWhere = buildFilterQuery({
            table: leadTable,
            filter: params.filter,
            filterColumns: ALLOWED_FILTER_COLUMNS,
        });

        if (filterWhere) {
            baseWhere = and(baseWhere, filterWhere) as SQL<unknown>;
        }
    }

    // 1. Basic aggregates (only non-deleted leads)
    const [{ totalLeads, avgLeadValue, newBusinessValue }] = await db
        .select({
            totalLeads: sql<number>`COUNT(*)`,
            avgLeadValue: sql<string>`
            COALESCE(
              CAST(AVG(CAST(${leadTable.estimatedValue} AS DECIMAL)) AS numeric(10,2)), 
              0
            )
          `,
            newBusinessValue: sql<string>`
            COALESCE(
              CAST(
                SUM(CAST(${leadTable.estimatedValue} AS DECIMAL) * ${leadTable.confidence} / 100.0) 
                AS numeric(10,2)
              ), 
              0
            )
          `,
        })
        .from(leadTable)
        .where(baseWhere);

    // avg close rate (days) - Date Lead Entered to Date Lead moved to Won status
    // Only calculate for leads that have been won
    const avgCloseRateWhere = and(
        baseWhere,
        isNotNull(leadTable.wonAt)
    ) as SQL<unknown>;

    const avgCloseRateResult = await db
        .select({
            avgCloseRate: sql<string>`
            AVG(
              EXTRACT(DAY FROM (${leadTable.wonAt} - ${leadTable.createdAt}))
            )
          `,
        })
        .from(leadTable)
        .where(avgCloseRateWhere);

    const avgCloseRate = avgCloseRateResult[0]?.avgCloseRate
        ? parseFloat(avgCloseRateResult[0].avgCloseRate)
        : 0;

    // total project income
    // Formula: [(estimated value - estimated cost) * confidence level / 100]
    // Only for PROJECT classification with status: QUALIFIED, IN_PROGRESS, WITH_CLIENT
    const projectIncomeWhere = and(
        baseWhere,
        eq(leadTable.classification, LEAD_CLASSIFICATION.PROJECT),
        inArray(leadTable.status, [
            LEAD_STATUS.QUALIFIED,
            LEAD_STATUS.IN_PROGRESS,
            LEAD_STATUS.WITH_CLIENT,
        ])
    ) as SQL<unknown>;

    const [{ totalProjectIncome }] = await db
        .select({
            totalProjectIncome: sql<string>`
              COALESCE(
                CAST(
                  SUM(
                    (
                      CAST(COALESCE(${leadTable.estimatedValue}, 0) AS DECIMAL) - 
                      CAST(COALESCE(${leadTable.estimatedCost}, 0) AS DECIMAL)
                    ) * (${leadTable.confidence} / 100.0)
                  ) AS numeric(10,2)
                ),
                0.00
              )
            `,
        })
        .from(leadTable)
        .where(projectIncomeWhere);

    // total retainer income
    // Formula: [(estimated value - estimated cost) * confidence level / 100]
    // Only for RETAINER classification with status: QUALIFIED, IN_PROGRESS, WITH_CLIENT
    const retainerIncomeWhere = and(
        baseWhere,
        eq(leadTable.classification, LEAD_CLASSIFICATION.RETAINER),
        inArray(leadTable.status, [
            LEAD_STATUS.QUALIFIED,
            LEAD_STATUS.IN_PROGRESS,
            LEAD_STATUS.WITH_CLIENT,
        ])
    ) as SQL<unknown>;

    const [{ totalRetainerIncome }] = await db
        .select({
            totalRetainerIncome: sql<string>`
              COALESCE(
                CAST(
                  SUM(
                    (
                      CAST(COALESCE(${leadTable.estimatedValue}, 0) AS DECIMAL) - 
                      CAST(COALESCE(${leadTable.estimatedCost}, 0) AS DECIMAL)
                    ) * (${leadTable.confidence} / 100.0)
                  ) AS numeric(10,2)
                ),
                0.00
              )
            `,
        })
        .from(leadTable)
        .where(retainerIncomeWhere);

    // 2. Grouped counts by status (only non-deleted leads)
    const statusRows = await db
        .select({
            status: leadTable.status,
            count: sql<number>`COUNT(*)`,
        })
        .from(leadTable)
        .where(baseWhere)
        .groupBy(leadTable.status);

    // 3. Grouped counts by classification (only non-deleted leads)
    const classificationRows = await db
        .select({
            classification: leadTable.classification,
            count: sql<number>`COUNT(*)`,
        })
        .from(leadTable)
        .where(baseWhere)
        .groupBy(leadTable.classification);

    // 4. Grouped sums by type (only non-deleted leads)
    const typeRows = await db
        .select({
            type: leadTable.type,
            value: sql<string>`
              COALESCE(
                CAST(SUM(CAST(${leadTable.estimatedValue} AS DECIMAL)) AS numeric(10,2)), 
                0
              )
            `,
        })
        .from(leadTable)
        .where(baseWhere)
        .groupBy(leadTable.type);

    // --- Map results with fallbacks ---
    const byStatus: Record<string, { totalCount: number; percent: string }> =
        {};
    Object.values(LEAD_STATUS).forEach((status) => {
        const row = statusRows.find((s) => s.status === status);

        const count = row?.count ?? 0;

        const percent =
            totalLeads && totalLeads > 0
                ? ((count / totalLeads) * 100).toFixed(2)
                : "0.00";

        byStatus[status] = { totalCount: count, percent };
    });

    const classification: Record<string, number> = {};
    Object.values(LEAD_CLASSIFICATION).forEach((p) => {
        const row = classificationRows.find((r) => r.classification === p);
        classification[p] = row?.count ?? 0;
    });

    const types: Record<string, string> = {};
    Object.values(LEAD_TYPE).forEach((t) => {
        const row = typeRows.find((r) => r.type === t);
        types[t] = row?.value ?? "0.00";
    });

    return {
        totalActiveLeads: totalLeads,
        avgLeadValue: avgLeadValue ?? "0.00",
        totalLeadsValue: newBusinessValue ?? "0.00",
        byStatus,
        classification,
        types,
        totalProjectIncome,
        totalRetainerIncome,
        avgCloseRate,
    } as GetLeadAnalyticsApiResponse["result"];
}

export async function deleteLead(id: string) {
    // Check if lead exists
    const [existingLead] = await db
        .select({ id: leadTable.id })
        .from(leadTable)
        .where(and(eq(leadTable.id, id), eq(leadTable.isDeleted, false)));

    if (!existingLead) {
        throw new Error("Lead not found!");
    }

    // Cascade to time entries logged against this lead so they stop appearing
    // in user dashboards / time-tracker views once the lead is removed.
    await db.transaction(async (trx) => {
        await trx
            .update(leadTable)
            .set({ isDeleted: true })
            .where(eq(leadTable.id, id));

        await trx
            .update(timeEntryTable)
            .set({ isDeleted: true })
            .where(
                and(
                    eq(timeEntryTable.leadId, id),
                    eq(timeEntryTable.isDeleted, false)
                )
            );
    });

    return id;
}

export async function getArchivedLeads(params: ApiParams) {
    const { sort, search, filter } = params;

    const ownerTable = alias(users, "owner");
    const createdByTable = alias(users, "created_by");

    let defaultWhere = eq(leadTable.isDeleted, true);

    const query = db
        .select(getLeadSelect())
        .from(leadTable)
        .innerJoin(ownerTable, eq(leadTable.ownerId, ownerTable.id))
        .innerJoin(createdByTable, eq(leadTable.createdBy, createdByTable.id))
        .leftJoin(
            uploadTable,
            eq(uploadTable.id, leadTable.estimatedCostFileId)
        );

    // Apply pagination only if limit > 0
    if (params.limit && params.limit > 0) {
        query.limit(params.limit).offset(params.offset);
    }

    // Build custom multi-field search for project name and company name
    const searchWhere = search?.value
        ? or(
              ilike(leadTable.projectName, `%${search.value}%`),
              ilike(leadTable.companyName, `%${search.value}%`)
          )
        : undefined;

    const sortingQuery = buildSortQuery({
        table: leadTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    // Build filter query
    const filterWhere = buildFilterQuery({
        table: leadTable,
        filter,
        filterColumns: ALLOWED_FILTER_COLUMNS,
    });

    // Combine all where conditions with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    if (filterWhere) {
        defaultWhere = and(defaultWhere, filterWhere) as SQL<unknown>;
    }

    const leads = await query.where(defaultWhere);

    const totalItemsCount = await getTotalCount({
        table: leadTable,
        where: defaultWhere,
    });

    const leadsWithUrl = await Promise.all(
        leads.map(async (lead) => {
            if (!lead.file || !lead.file.key) {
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
