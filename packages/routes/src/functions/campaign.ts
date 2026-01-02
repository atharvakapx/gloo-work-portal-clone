import type {
    Campaign,
    GetCampaignStatsApiResponse,
} from "@gloo-work-portal/api-types";
import {
    buildFilterQuery,
    buildSortQuery,
} from "@gloo-work-portal/api-utils/db";
import {
    APPS,
    APP_ACCESS_TYPES,
    BILLING_STATUS,
    CAMPAIGN_LOG_TYPES,
    CAMPAIGN_STATUS,
    NOTIFICATION_TYPES,
    POOF_PROFIT_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    appAccessTable,
    campaignFileTable,
    campaignLogsTable,
    campaignTable,
    clientTable,
    projectInvoiceTable,
    projectTable,
    uploadTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type { NewCampaign } from "@gloo-work-portal/db/types";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/services/notifications";
import { storage } from "@gloo-work-portal/services/storage";
import type { ApiParams } from "@gloo-work-portal/types/api";
import { formatNumber } from "@gloo-work-portal/utils/general";
import type {
    CreateCampaignSchema,
    UpdateCampaignSchema,
} from "@gloo-work-portal/validators/campaign";
import { SQL, and, countDistinct, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = [
    "status",
    "startDate",
    "endDate",
    "billedAmount",
    "spentAmount",
    "poofProfitAmount",
    "createdAt",
];
const ALLOWED_FILTER_COLUMNS = ["status", "billingStatus"];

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
        additionalLinks: campaignTable.additionalLinks,
        project: {
            id: projectTable.id,
            title: projectTable.title,
        },
        client: {
            id: clientTable.id,
            name: clientTable.organizationName,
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
        additionalLinks: data.additionalLinks,
    };

    const campaign = await db.transaction(async (tx) => {
        const [campaign] = await tx
            .insert(campaignTable)
            .values(campaignData)
            .returning({
                id: campaignTable.id,
            });

        if (data.fileId) {
            const [upload] = await tx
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

    // Notify admins about new campaign creation
    const adminAccessList = await db
        .select({ userId: appAccessTable.userId })
        .from(appAccessTable)
        .where(
            and(
                eq(appAccessTable.app, APPS.CASHFLOW_MANAGER),
                eq(appAccessTable.accessType, APP_ACCESS_TYPES.ADMIN)
            )
        );

    const adminUserIds = adminAccessList.map((a) => a.userId);

    if (adminUserIds.length > 0) {
        await notificationService.sendToUsers(adminUserIds, {
            type: NOTIFICATION_TYPES.CAMPAIGNS.CAMPAIGN_CREATED,
            title: "New Campaign Created",
            description: `A new campaign with billed amount S$ ${formatNumber(data.billedAmount, true)} has been created`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/cashflow/campaigns`,
            priority: "medium",
        });
    }

    return campaign;
}

export async function getAllCampaigns(params: ApiParams) {
    const { sort, search, filter } = params;

    let defaultWhere = and(
        eq(campaignTable.isDeleted, false),
        eq(projectTable.isDeleted, false),
        eq(clientTable.isDeleted, false)
    );

    const query = db
        .select(getCampaignSelect())
        .from(campaignTable)
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .limit(params.limit)
        .offset(params.offset);

    // Build custom multi-field search for client name and project name
    const searchWhere = search?.value
        ? or(
              ilike(clientTable.organizationName, `%${search.value}%`),
              ilike(projectTable.title, `%${search.value}%`)
          )
        : undefined;

    // Build filter query
    const filterWhere = buildFilterQuery({
        table: campaignTable,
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

    const sortingQuery = buildSortQuery({
        table: campaignTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const campaigns = await query.where(defaultWhere);

    // Build count query with joins for search
    const [{ totalItemsCount }] = await db
        .select({ totalItemsCount: countDistinct(campaignTable.id) })
        .from(campaignTable)
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .where(defaultWhere);

    const result: Campaign[] = [];

    for (const campaign of campaigns) {
        const [file] = await db
            .select({
                id: uploadTable.id,
                key: uploadTable.key,
                isPublic: uploadTable.isPublic,
            })
            .from(campaignFileTable)
            .innerJoin(
                uploadTable,
                eq(uploadTable.id, campaignFileTable.fileId)
            )
            .where(eq(campaignFileTable.campaignId, campaign.id));

        if (!file || !file.key) {
            result.push({
                ...campaign,
                file: {
                    id: null,
                    key: null,
                    isPublic: null,
                    url: null,
                },
            });
            continue;
        }

        const url = await storage.getFileUrl({
            key: file.key,
            isPublic: file.isPublic,
        });

        result.push({
            ...campaign,
            file: {
                url,
                ...file,
            },
        });
    }

    return {
        campaigns: result,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

function getCampaignLogSelect() {
    return {
        id: campaignLogsTable.id,
        type: campaignLogsTable.type,
        statusFrom: campaignLogsTable.statusFrom,
        statusTo: campaignLogsTable.statusTo,
        spentAmountFrom: campaignLogsTable.spentAmountFrom,
        spentAmountTo: campaignLogsTable.spentAmountTo,
        createdAt: campaignLogsTable.createdAt,
        changedBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function getCampaignById(campaignId: string) {
    const [campaign] = await db
        .select(getCampaignSelect())
        .from(campaignTable)
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .where(eq(campaignTable.id, campaignId));

    if (!campaign) {
        return null;
    }

    const [file] = await db
        .select({
            id: uploadTable.id,
            key: uploadTable.key,
            isPublic: uploadTable.isPublic,
        })
        .from(campaignFileTable)
        .innerJoin(uploadTable, eq(uploadTable.id, campaignFileTable.fileId))
        .where(eq(campaignFileTable.campaignId, campaign.id));

    const logs = await db
        .select(getCampaignLogSelect())
        .from(campaignLogsTable)
        .innerJoin(users, eq(campaignLogsTable.changedBy, users.id))
        .where(eq(campaignLogsTable.campaignId, campaign.id))
        .orderBy(desc(campaignLogsTable.createdAt));

    if (!file || !file?.key) {
        return {
            ...campaign,
            file: {
                id: null,
                key: null,
                isPublic: null,
                url: null,
            },
            logs,
        };
    }

    const url = await storage.getFileUrl({
        key: file.key,
        isPublic: file.isPublic,
    });

    return {
        ...campaign,
        file: {
            url,
            ...file,
        },
        logs,
    };
}

export async function updateCampaign(
    data: UpdateCampaignSchema & { id: string },
    userId: string
) {
    // Check if campaign exists and get current status and spent amount
    const [existingCampaign] = await db
        .select({
            id: campaignTable.id,
            status: campaignTable.status,
            spentAmount: campaignTable.spentAmount,
            billedAmount: campaignTable.billedAmount,
        })
        .from(campaignTable)
        .where(eq(campaignTable.id, data.id));

    if (!existingCampaign) {
        throw new Error("Campaign not found!");
    }

    const campaignData: Partial<NewCampaign> = {};

    if (data.billedAmount)
        campaignData.billedAmount = data.billedAmount.toFixed(2);

    if (data.billingStatus) campaignData.billingStatus = data.billingStatus;

    if (data.endDate)
        campaignData.endDate = new Date(data.endDate).toISOString();

    if (data.startDate)
        campaignData.startDate = new Date(data.startDate).toISOString();

    if (data.poofProfitAmount)
        campaignData.poofProfitAmount = data.poofProfitAmount.toFixed(2);

    if (data.poofProfitType) campaignData.poofProfitType = data.poofProfitType;

    if (data.spentAmount)
        campaignData.spentAmount = data.spentAmount.toFixed(2);

    if (data.status) campaignData.status = data.status;

    if (data.additionalLinks !== undefined) {
        campaignData.additionalLinks = data.additionalLinks;
    }

    // If no updatable fields are provided, skip DB write
    if (Object.keys(campaignData).length === 0) {
        throw new Error("No valid fields to update.");
    }

    await db.transaction(async (tx) => {
        if (data.fileId) {
            const [upload] = await tx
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

            // delete prev file
            await tx
                .delete(campaignFileTable)
                .where(eq(campaignFileTable.campaignId, data.id));

            // add new
            await tx.insert(campaignFileTable).values({
                campaignId: data.id,
                fileId: data.fileId,
            });
        }

        // Log status change if status was updated
        if (
            data.status &&
            existingCampaign.status &&
            data.status !== existingCampaign.status
        ) {
            await tx.insert(campaignLogsTable).values({
                campaignId: data.id,
                type: CAMPAIGN_LOG_TYPES.STATUS_CHANGE,
                statusFrom: existingCampaign.status,
                statusTo: data.status,
                changedBy: userId,
            });
        }

        // Log spent amount change if spent amount was updated
        if (data.spentAmount) {
            const existingSpentAmount = existingCampaign.spentAmount
                ? parseFloat(existingCampaign.spentAmount)
                : 0;
            const newSpentAmount = parseFloat(data.spentAmount.toFixed(2));

            if (existingSpentAmount !== newSpentAmount) {
                await tx.insert(campaignLogsTable).values({
                    campaignId: data.id,
                    type: CAMPAIGN_LOG_TYPES.SPENT_AMOUNT_CHANGE,
                    spentAmountFrom: existingSpentAmount.toFixed(2),
                    spentAmountTo: newSpentAmount.toFixed(2),
                    changedBy: userId,
                });
            }
        }

        await tx
            .update(campaignTable)
            .set(campaignData)
            .where(eq(campaignTable.id, data.id));
    });

    // Notify admins if status changed
    if (data.status && data.status !== existingCampaign.status) {
        const adminAccessList = await db
            .select({ userId: appAccessTable.userId })
            .from(appAccessTable)
            .where(
                and(
                    eq(appAccessTable.app, APPS.CASHFLOW_MANAGER),
                    eq(appAccessTable.accessType, APP_ACCESS_TYPES.ADMIN)
                )
            );

        const adminUserIds = adminAccessList.map((a) => a.userId);

        if (adminUserIds.length > 0) {
            await notificationService.sendToUsers(adminUserIds, {
                type: NOTIFICATION_TYPES.CAMPAIGNS.CAMPAIGN_STATUS_CHANGED,
                title: "Campaign Status Updated",
                description: `Campaign status changed from ${existingCampaign.status} to ${data.status}`,
                link: `${API_ENV.WEBAPP_URL}/dashboard/cashflow/campaigns`,
                priority: "medium",
            });
        }
    }

    return data.id;
}

export async function getCampaignStats(params?: ApiParams) {
    // Build filter query for date filtering
    const filterWhere = buildFilterQuery({
        table: campaignTable,
        filter: params?.filter,
        filterColumns: ["startDate", "endDate", "createdAt"],
    });

    const baseWhere = filterWhere ? filterWhere : undefined;

    // 1. Basic aggregates
    let aggregatesQuery = db
        .select({
            totalCampaigns: sql<number>`COUNT(*)`,
            totalCampaignsValue: sql<string>`COALESCE(CAST(SUM(${campaignTable.billedAmount}) AS numeric(10,2)), 0)`,
            totalPoofValue: sql<string>`
                COALESCE(
                    CAST(
                        SUM(
                            CASE 
                                WHEN ${campaignTable.poofProfitType} = 'percentage' 
                                THEN CAST(${campaignTable.billedAmount} AS numeric) * CAST(${campaignTable.poofProfitAmount} AS numeric) / 100
                                ELSE CAST(${campaignTable.poofProfitAmount} AS numeric)
                            END
                        ) AS numeric(10,2)
                    ), 
                    0
                )
            `,
            totalPaidMediaLiability: sql<string>`
                COALESCE(
                    CAST(
                        SUM(
                            CASE 
                                WHEN ${campaignTable.status} = ${CAMPAIGN_STATUS.ACTIVE} OR ${campaignTable.status} = ${CAMPAIGN_STATUS.ON_HOLD}
                                THEN (
                                    CAST(${campaignTable.billedAmount} AS numeric) - 
                                    CASE 
                                        WHEN ${campaignTable.poofProfitType} = ${POOF_PROFIT_TYPES.PERCENTAGE}
                                        THEN CAST(${campaignTable.billedAmount} AS numeric) * CAST(${campaignTable.poofProfitAmount} AS numeric) / 100
                                        ELSE CAST(${campaignTable.poofProfitAmount} AS numeric)
                                    END - 
                                    CAST(${campaignTable.spentAmount} AS numeric)
                                )
                                ELSE 0
                            END
                        ) AS numeric(10,2)
                    ), 
                    0
                )
            `,
        })
        .from(campaignTable);

    if (baseWhere) {
        aggregatesQuery = aggregatesQuery.where(
            baseWhere
        ) as typeof aggregatesQuery;
    }

    const [aggregates] = await aggregatesQuery;

    // 2. Grouped counts by status
    let statusQuery = db
        .select({
            status: campaignTable.status,
            count: sql<number>`COUNT(*)`,
        })
        .from(campaignTable)
        .groupBy(campaignTable.status);

    if (baseWhere) {
        statusQuery = statusQuery.where(baseWhere) as typeof statusQuery;
    }

    const statusRows = await statusQuery;

    // 3. Grouped sums by billing status (total campaign value amounts)
    let billingQuery = db
        .select({
            billingStatus: campaignTable.billingStatus,
            totalValue: sql<string>`COALESCE(CAST(SUM(${campaignTable.billedAmount}) AS numeric(10,2)), 0)`,
        })
        .from(campaignTable)
        .groupBy(campaignTable.billingStatus);

    if (baseWhere) {
        billingQuery = billingQuery.where(baseWhere) as typeof billingQuery;
    }

    const billingStatusRows = await billingQuery;

    // --- Map results with fallbacks ---
    const byStatus: Record<string, { totalCount: number; percent: string }> =
        {};
    const totalCampaigns = aggregates.totalCampaigns ?? 0;
    Object.values(CAMPAIGN_STATUS).forEach((status) => {
        const row = statusRows.find((s) => s.status === status);
        const count = row?.count ?? 0;
        const percent =
            totalCampaigns > 0
                ? ((count / totalCampaigns) * 100).toFixed(2)
                : "0.00";
        byStatus[status] = { totalCount: count, percent };
    });

    const billingStatus: Record<string, string> = {};
    Object.values(BILLING_STATUS).forEach((t) => {
        const row = billingStatusRows.find((r) => r.billingStatus === t);
        billingStatus[t] = row?.totalValue ?? "0.00";
    });

    return {
        totalCampaigns,
        totalPaidMediaLiability: aggregates.totalPaidMediaLiability ?? "0.00",
        totalPaidMediaRevenue: aggregates.totalCampaignsValue ?? "0.00",
        totalPoofValue: aggregates.totalPoofValue ?? "0.00",
        byStatus,
        billingStatus,
    } as GetCampaignStatsApiResponse["result"];
}

/**
 * Get total aggregated revenue for a project (sum of all paid invoices).
 */
export async function getProjectTotalRevenue(
    projectId: string
): Promise<number> {
    const [result] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${projectInvoiceTable.amount}), 0)`,
        })
        .from(projectInvoiceTable)
        .where(
            and(
                eq(projectInvoiceTable.projectId, projectId),
                eq(projectInvoiceTable.isPaid, true)
            )
        );

    return Number(result.total);
}

/**
 * Get sum of billedAmount from existing campaigns on a project.
 */
async function getExistingCampaignTotal(
    projectId: string,
    excludeCampaignId?: string
): Promise<number> {
    const conditions = [
        eq(campaignTable.projectId, projectId),
        eq(campaignTable.isDeleted, false),
    ];

    if (excludeCampaignId) {
        conditions.push(
            sql`${campaignTable.id} != ${excludeCampaignId}` as any
        );
    }

    const [result] = await db
        .select({
            total: sql<number>`COALESCE(SUM(${campaignTable.billedAmount}), 0)`,
        })
        .from(campaignTable)
        .where(and(...conditions));

    return Number(result.total);
}

/**
 * Validate that campaign billedAmount doesn't exceed project's total revenue.
 * Returns validation result with details for error messages.
 */
export async function validateCampaignBilledAmount(
    projectId: string,
    billedAmount: number,
    excludeCampaignId?: string
): Promise<{
    valid: boolean;
    projectRevenue: number;
    existingCampaignTotal: number;
    availableAmount: number;
}> {
    const [projectRevenue, existingCampaignTotal] = await Promise.all([
        getProjectTotalRevenue(projectId),
        getExistingCampaignTotal(projectId, excludeCampaignId),
    ]);

    const availableAmount = projectRevenue - existingCampaignTotal;
    const newTotal = existingCampaignTotal + billedAmount;

    return {
        valid: newTotal <= projectRevenue,
        projectRevenue,
        existingCampaignTotal,
        availableAmount,
    };
}
