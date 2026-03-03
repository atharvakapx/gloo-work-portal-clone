import type { Quotation } from "@gloo-work-portal/api-types";
import { buildSortQuery, getTotalCount } from "@gloo-work-portal/api-utils/db";
import {
    PROJECT_ACCESS_TYPES,
    QUOTATION_STATUS,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    clientContactsTable,
    clientTable,
    departmentTable,
    departmentUserTable,
    projectAccessTable,
    projectTable,
    quotationServiceTable,
    quotationTable,
    serviceTable,
    serviceUsersTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewProjectAccess,
    NewQuotation,
    NewQuotationService,
} from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateQuotationSchema,
    UpdateQuotationSchema,
} from "@gloo-work-portal/validators/quotation";
import { and, eq } from "drizzle-orm";
import { getPaginationMetadata } from "../utils/pagination";

type TransactionClient = Parameters<Parameters<typeof db.transaction>[0]>[0];

function getQuotationServiceSelect() {
    return {
        id: serviceTable.id,
        name: serviceTable.name,
        description: serviceTable.description,
    };
}

function getQuotationServiceUsersSelect() {
    return {
        userId: serviceUsersTable.userId,
        bHours: serviceUsersTable.bHours,
        nbHours: serviceUsersTable.nbHours,
        user: {
            id: users.id,
            name: users.name,
            baseCostPerHour: users.baseCostPerHour,
            agencyCostPerHour: users.agencyCostPerHour,
        },
        department: {
            id: departmentTable.id,
            name: departmentTable.name,
            baseRatePerHour: departmentTable.baseRatePerHour,
            agencyRatePerHour: departmentTable.agencyRatePerHour,
        },
    };
}

function getQuotationSelect() {
    return {
        id: quotationTable.id,
        totalCost: quotationTable.totalCost,
        totalExternalCosts: quotationTable.totalExternalCosts,
        externalCost: quotationTable.externalCost,
        agencyMarginPercentage: quotationTable.agencyMarginPercentage,
        pricingType: quotationTable.pricingType,
        status: quotationTable.status,

        createdBy: {
            id: users.id,
            name: users.name,
        },
        client: {
            id: clientTable.id,
            organizationName: clientTable.organizationName,
            address: clientTable.address,
            phone: clientTable.phone,
            website: clientTable.website,
        },
        project: {
            id: projectTable.id,
            title: projectTable.title,
            description: projectTable.description,
            startDate: projectTable.startDate,
            endDate: projectTable.endDate,
            status: projectTable.status,
        },
    };
}

async function syncProjectTeamFromQuotation(
    tx: TransactionClient,
    {
        quotationId,
        projectId,
    }: {
        quotationId: string;
        projectId: string;
    }
) {
    const serviceUsers = await tx
        .select({
            userId: serviceUsersTable.userId,
            bHours: serviceUsersTable.bHours,
            nbHours: serviceUsersTable.nbHours,
        })
        .from(quotationServiceTable)
        .innerJoin(
            serviceUsersTable,
            eq(quotationServiceTable.serviceId, serviceUsersTable.serviceId)
        )
        .where(eq(quotationServiceTable.quotationId, quotationId));

    if (serviceUsers.length === 0) {
        return;
    }

    const userHours = new Map<string, { bHours: number; nbHours: number }>();

    for (const entry of serviceUsers) {
        const bHours = entry.bHours ? parseFloat(entry.bHours) : 0;
        const nbHours = entry.nbHours ? parseFloat(entry.nbHours) : 0;

        if (bHours <= 0 && nbHours <= 0) {
            continue;
        }

        const existing = userHours.get(entry.userId) ?? {
            bHours: 0,
            nbHours: 0,
        };

        userHours.set(entry.userId, {
            bHours: Number((existing.bHours + bHours).toFixed(2)),
            nbHours: Number((existing.nbHours + nbHours).toFixed(2)),
        });
    }

    if (userHours.size === 0) {
        return;
    }

    const existingAccess = await tx
        .select({
            userId: projectAccessTable.userId,
            bHours: projectAccessTable.bHours,
            nbHours: projectAccessTable.nbHours,
        })
        .from(projectAccessTable)
        .where(eq(projectAccessTable.projectId, projectId));

    const inserts: NewProjectAccess[] = [];
    const updates: {
        userId: string;
        bHours: number;
        nbHours: number;
    }[] = [];

    for (const [userId, hours] of userHours.entries()) {
        const existing = existingAccess.find(
            (entry) => entry.userId === userId
        );

        if (!existing) {
            inserts.push({
                projectId,
                userId,
                accessType: PROJECT_ACCESS_TYPES.EXTERNAL,
                bHours: hours.bHours.toFixed(2),
                nbHours: hours.nbHours.toFixed(2),
            });
            continue;
        }

        const existingBHours = existing.bHours
            ? parseFloat(existing.bHours)
            : 0;
        const existingNbHours = existing.nbHours
            ? parseFloat(existing.nbHours)
            : 0;

        if (
            Number(existingBHours.toFixed(2)) !== hours.bHours ||
            Number(existingNbHours.toFixed(2)) !== hours.nbHours
        ) {
            updates.push({
                userId,
                bHours: hours.bHours,
                nbHours: hours.nbHours,
            });
        }
    }

    if (inserts.length > 0) {
        await tx.insert(projectAccessTable).values(inserts);
    }

    for (const update of updates) {
        await tx
            .update(projectAccessTable)
            .set({
                bHours: update.bHours.toFixed(2),
                nbHours: update.nbHours.toFixed(2),
            })
            .where(
                and(
                    eq(projectAccessTable.projectId, projectId),
                    eq(projectAccessTable.userId, update.userId)
                )
            );
    }
}

export async function getProjectForQuotation(projectId: string) {
    const [project] = await db
        .select({
            id: projectTable.id,
            title: projectTable.title,
            status: projectTable.status,
            startDate: projectTable.startDate,
            endDate: projectTable.endDate,
            client: {
                id: clientTable.id,
                name: clientTable.organizationName,
            },
        })
        .from(projectTable)
        .innerJoin(clientTable, eq(projectTable.clientId, clientTable.id))
        .where(
            and(
                eq(projectTable.id, projectId),
                eq(projectTable.isDeleted, false)
            )
        );

    return project ?? null;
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

    // Calculate totalExternalCosts from externalCost and agencyMarginPercentage if provided
    let calculatedTotalExternalCosts = data.totalExternalCosts;
    if (
        data.externalCost !== undefined &&
        data.agencyMarginPercentage !== undefined
    ) {
        calculatedTotalExternalCosts =
            data.externalCost +
            (data.externalCost * data.agencyMarginPercentage) / 100;
    }

    const quotationData: NewQuotation = {
        createdBy: data.createdBy,
        clientId: project.clientId,
        projectId: data.projectId,
        pricingType: data.pricingType,
        totalCost: data.totalCost.toFixed(2),
        totalExternalCosts: calculatedTotalExternalCosts
            ? calculatedTotalExternalCosts.toFixed(2)
            : null,
        externalCost: data.externalCost ? data.externalCost.toFixed(2) : null,
        agencyMarginPercentage: data.agencyMarginPercentage
            ? data.agencyMarginPercentage.toFixed(2)
            : null,
        status: data.status ?? QUOTATION_STATUS.PENDING,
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
        .innerJoin(projectTable, eq(quotationTable.projectId, projectTable.id))
        .innerJoin(clientTable, eq(quotationTable.clientId, clientTable.id))
        .innerJoin(users, eq(quotationTable.createdBy, users.id))
        .where(eq(quotationTable.id, id));

    if (!quotation) {
        return null;
    }

    const services = await db
        .select(getQuotationServiceSelect())
        .from(quotationServiceTable)
        .innerJoin(
            serviceTable,
            eq(quotationServiceTable.serviceId, serviceTable.id)
        )
        .where(eq(quotationServiceTable.quotationId, id));

    // Calculate costs for each service
    const servicesWithCosts = await Promise.all(
        services.map(async (service) => {
            const serviceUsers = await db
                .select(getQuotationServiceUsersSelect())
                .from(serviceUsersTable)
                .innerJoin(users, eq(serviceUsersTable.userId, users.id))
                .leftJoin(
                    departmentUserTable,
                    eq(serviceUsersTable.userId, departmentUserTable.userId)
                )
                .leftJoin(
                    departmentTable,
                    eq(departmentUserTable.departmentId, departmentTable.id)
                )
                .where(eq(serviceUsersTable.serviceId, service.id));

            const getAgencyRate = (au: (typeof serviceUsers)[number]) => {
                const userRate =
                    au.user.agencyCostPerHour !== null &&
                    au.user.agencyCostPerHour !== undefined
                        ? Number(au.user.agencyCostPerHour)
                        : null;

                if (userRate !== null && userRate > 0) {
                    return userRate;
                }

                const deptRate =
                    au.department?.agencyRatePerHour !== null &&
                    au.department?.agencyRatePerHour !== undefined
                        ? Number(au.department.agencyRatePerHour)
                        : null;

                if (deptRate !== null && deptRate > 0) {
                    return deptRate;
                }

                return 0;
            };

            const getBaseRate = (au: (typeof serviceUsers)[number]) => {
                const userRate =
                    au.user.baseCostPerHour !== null &&
                    au.user.baseCostPerHour !== undefined
                        ? Number(au.user.baseCostPerHour)
                        : null;

                if (userRate !== null && userRate > 0) {
                    return userRate;
                }

                const deptRate =
                    au.department?.baseRatePerHour !== null &&
                    au.department?.baseRatePerHour !== undefined
                        ? Number(au.department.baseRatePerHour)
                        : null;

                if (deptRate !== null && deptRate > 0) {
                    return deptRate;
                }

                return 0;
            };

            const totalHours = (au: (typeof serviceUsers)[number]) =>
                Number(au.bHours) + Number(au.nbHours);

            const agencyCost = serviceUsers
                .reduce(
                    (acc, au) => acc + getAgencyRate(au) * totalHours(au),
                    0
                )
                .toFixed(2);

            const baseCost = serviceUsers
                .reduce((acc, au) => acc + getBaseRate(au) * totalHours(au), 0)
                .toFixed(2);

            const suggestedCost = serviceUsers
                .reduce(
                    (acc, au) =>
                        acc +
                        getAgencyRate(au) * Number(au.bHours) +
                        getBaseRate(au) * Number(au.nbHours),
                    0
                )
                .toFixed(2);

            return {
                ...service,
                baseCost,
                agencyCost,
                suggestedCost,
            };
        })
    );

    // Fetch client contacts
    const clientContacts = await db
        .select({
            name: clientContactsTable.name,
            email: clientContactsTable.email,
            isPrimary: clientContactsTable.isPrimary,
            clientId: clientContactsTable.clientId,
        })
        .from(clientContactsTable)
        .where(eq(clientContactsTable.clientId, quotation.client.id));

    return {
        ...quotation,
        client: {
            ...quotation.client,
            clientContacts,
        },
        services: servicesWithCosts,
    };
}

export async function getAllQuotations(params: ApiParams, createdBy?: string) {
    const { sort } = params;

    const query = db
        .select(getQuotationSelect())
        .from(quotationTable)
        .innerJoin(projectTable, eq(quotationTable.projectId, projectTable.id))
        .innerJoin(clientTable, eq(quotationTable.clientId, clientTable.id))
        .innerJoin(users, eq(quotationTable.createdBy, users.id));

    if (createdBy) {
        query.where(eq(quotationTable.createdBy, createdBy));
    }

    const sortingQuery = buildSortQuery({
        table: quotationTable,
        sort,
        sortColumns: ["createdAt", "totalCost", "totalExternalCosts"],
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const rawQuotations = await query;

    const totalItemsCount = await getTotalCount({
        table: quotationTable,
        where: createdBy ? eq(quotationTable.createdBy, createdBy) : undefined,
    });

    const quotations: Quotation[] = [];

    for (const quotation of rawQuotations) {
        const services = await db
            .select(getQuotationServiceSelect())
            .from(quotationServiceTable)
            .innerJoin(
                serviceTable,
                eq(quotationServiceTable.serviceId, serviceTable.id)
            )
            .where(eq(quotationServiceTable.quotationId, quotation.id));

        // Calculate costs for each service (simplified - just return basic service data for list view)
        quotations.push({
            ...quotation,
            services: services,
        });
    }

    return {
        quotations,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function updateQuotation(id: string, data: UpdateQuotationSchema) {
    const [quotation] = await db
        .select({
            id: quotationTable.id,
            projectId: quotationTable.projectId,
            status: quotationTable.status,
        })
        .from(quotationTable)
        .where(eq(quotationTable.id, id));

    if (!quotation) {
        throw new Error("Quotation not found!");
    }

    const updateData: Partial<NewQuotation> = {};
    const shouldSyncProjectTeam =
        data.status === QUOTATION_STATUS.APPROVED &&
        quotation.status !== QUOTATION_STATUS.APPROVED;

    if (data.status) {
        updateData.status = data.status;
    }

    if (data.pricingType) {
        updateData.pricingType = data.pricingType;
    }

    if (data.totalCost !== undefined) {
        updateData.totalCost = data.totalCost.toFixed(2);
    }

    // Calculate totalExternalCosts from externalCost and agencyMarginPercentage if provided
    if (
        data.externalCost !== undefined &&
        data.agencyMarginPercentage !== undefined
    ) {
        const calculatedTotalExternalCosts =
            data.externalCost +
            (data.externalCost * data.agencyMarginPercentage) / 100;
        updateData.totalExternalCosts = calculatedTotalExternalCosts.toFixed(2);
    } else if (data.totalExternalCosts !== undefined) {
        updateData.totalExternalCosts = data.totalExternalCosts.toFixed(2);
    }

    if (data.externalCost !== undefined) {
        updateData.externalCost = data.externalCost
            ? data.externalCost.toFixed(2)
            : null;
    }

    if (data.agencyMarginPercentage !== undefined) {
        updateData.agencyMarginPercentage = data.agencyMarginPercentage
            ? data.agencyMarginPercentage.toFixed(2)
            : null;
    }

    if (data.projectId && data.projectId !== quotation.projectId) {
        const [project] = await db
            .select({ id: projectTable.id, clientId: projectTable.clientId })
            .from(projectTable)
            .where(eq(projectTable.id, data.projectId));

        if (!project) {
            throw new Error("Project not found!");
        }

        updateData.projectId = project.id;
        updateData.clientId = project.clientId;
    }

    await db.transaction(async (tx) => {
        if (Object.keys(updateData).length > 0) {
            await tx
                .update(quotationTable)
                .set(updateData)
                .where(eq(quotationTable.id, id));
        }

        if (data.services !== undefined) {
            await tx
                .delete(quotationServiceTable)
                .where(eq(quotationServiceTable.quotationId, id));

            if (data.services.length > 0) {
                const quotationServices: NewQuotationService[] =
                    data.services.map((service) => ({
                        quotationId: id,
                        serviceId: service.serviceId,
                    }));

                await tx
                    .insert(quotationServiceTable)
                    .values(quotationServices);
            }
        }

        if (shouldSyncProjectTeam) {
            await syncProjectTeamFromQuotation(tx, {
                quotationId: id,
                projectId: data.projectId ?? quotation.projectId,
            });
        }
    });

    return { id };
}
