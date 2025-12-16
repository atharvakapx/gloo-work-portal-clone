import type {
    Campaign,
    GetCampaignStatsApiResponse,
} from "@gloo-work-portal/api-types";
import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    APPS,
    APP_ACCESS_TYPES,
    BILLING_STATUS,
    CAMPAIGN_STATUS,
    NOTIFICATION_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    appAccessTable,
    campaignFileTable,
    campaignTable,
    clientTable,
    projectTable,
    uploadTable,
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
import { and, eq, sql } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["status", "startDate", "endDate", "createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["spentAmount", "billingStatus", "status"];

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
    const { sort, search } = params;

    const query = db
        .select(getCampaignSelect())
        .from(campaignTable)
        .innerJoin(clientTable, eq(campaignTable.clientId, clientTable.id))
        .innerJoin(projectTable, eq(campaignTable.projectId, projectTable.id))
        .limit(params.limit)
        .offset(params.offset);

    const where = buildSearchQuery({
        table: campaignTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    const sortingQuery = buildSortQuery({
        table: campaignTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const campaigns = await query.where(where);

    const totalItemsCount = await getTotalCount({
        table: campaignTable,
        where,
    });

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

    if (!file || !file?.key) {
        return {
            ...campaign,
            file: {
                id: null,
                key: null,
                isPublic: null,
                url: null,
            },
        };
    }

    const url = await storage.getFileUrl({
        key: file.key,
        isPublic: file.isPublic,
    });

    console.log("=".repeat(50), "url", url);

    return {
        ...campaign,
        file: {
            url,
            ...file,
        },
    };
}

export async function updateCampaign(
    data: UpdateCampaignSchema & { id: string }
) {
    // Check if campaign exists and get current status
    const [existingCampaign] = await db
        .select({
            id: campaignTable.id,
            status: campaignTable.status,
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

export async function getCampaignStats() {
    // 1. Basic aggregates
    const [{ totalCampaigns, avgCampaignValue, totalCampaignsValue }] = await db
        .select({
            totalCampaigns: sql<number>`COUNT(*)`,

            avgCampaignValue: sql<string>`COALESCE(CAST(AVG(${campaignTable.billedAmount}) AS numeric(10,2)), 0)`,

            totalCampaignsValue: sql<string>`COALESCE(CAST(SUM(${campaignTable.billedAmount}) AS numeric(10,2)), 0)`,
        })
        .from(campaignTable);

    // 2. Grouped counts by status
    const statusRows = await db
        .select({
            status: campaignTable.status,
            count: sql<number>`COUNT(*)`,
        })
        .from(campaignTable)
        .groupBy(campaignTable.status);

    // 3. Grouped counts by billing status
    const billingStatusRows = await db
        .select({
            billingStatus: campaignTable.billingStatus,
            count: sql<number>`COUNT(*)`,
        })
        .from(campaignTable)
        .groupBy(campaignTable.billingStatus);

    // --- Map results with fallbacks ---
    const byStatus: Record<string, { totalCount: number; percent: string }> =
        {};
    Object.values(CAMPAIGN_STATUS).forEach((status) => {
        const row = statusRows.find((s) => s.status === status);
        const count = row?.count ?? 0;
        const percent = totalCampaigns
            ? ((count / totalCampaigns) * 100).toFixed(2)
            : "0.00";
        byStatus[status] = { totalCount: count, percent };
    });

    const billingStatus: Record<string, number> = {};
    Object.values(BILLING_STATUS).forEach((t) => {
        const row = billingStatusRows.find((r) => r.billingStatus === t);
        billingStatus[t] = row?.count ?? 0;
    });

    return {
        totalCampaigns,
        avgCampaignValue: avgCampaignValue ?? "0.00",
        totalCampaignsValue: totalCampaignsValue ?? "0.00",
        byStatus,
        billingStatus,
    } as GetCampaignStatsApiResponse["result"];
}
